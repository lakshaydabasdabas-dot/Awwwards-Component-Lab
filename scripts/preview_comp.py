#!/usr/bin/env python3
"""Headless Chrome CDP runtime verifier & 1440px/390px screenshot renderer.

Usage:
  python3 scripts/preview_comp.py src/components/01-heroes/COMP-001-Foo.tsx [...]
  python3 scripts/preview_comp.py --verify-showcase [--verify-accepted] [--no-screenshots]
"""
from __future__ import annotations

import argparse
import base64
import hashlib
import json
import os
import shutil
import socket
import struct
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def _free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


class _CdpSocket:
    """Minimal RFC-6455 localhost WebSocket client for Chrome DevTools Protocol."""

    def __init__(self, ws_url: str, timeout: float = 15.0) -> None:
        u = urllib.parse.urlparse(ws_url)
        self._sock = socket.create_connection((u.hostname or "127.0.0.1", u.port or 80), timeout=timeout)
        key = base64.b64encode(os.urandom(16)).decode()
        path = u.path + (f"?{u.query}" if u.query else "")
        req = (
            f"GET {path} HTTP/1.1\r\n"
            f"Host: {u.netloc}\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Key: {key}\r\n"
            "Sec-WebSocket-Version: 13\r\n\r\n"
        )
        self._sock.sendall(req.encode("ascii"))
        buf = b""
        while b"\r\n\r\n" not in buf:
            chunk = self._sock.recv(4096)
            if not chunk:
                raise RuntimeError("CDP WebSocket handshake closed")
            buf += chunk
        self._buf = buf.split(b"\r\n\r\n", 1)[1]
        self._seq = 0
        self.events: list[dict] = []

    def close(self) -> None:
        try:
            self._sock.close()
        except OSError:
            pass

    def _read_exact(self, n: int) -> bytes:
        while len(self._buf) < n:
            chunk = self._sock.recv(65536)
            if not chunk:
                raise RuntimeError("CDP socket EOF")
            self._buf += chunk
        out, self._buf = self._buf[:n], self._buf[n:]
        return out

    def _recv_frame(self) -> tuple[int, bytes]:
        while True:
            b1, b2 = self._read_exact(2)
            opcode = b1 & 0x0F
            length = b2 & 0x7F
            if length == 126:
                length = struct.unpack("!H", self._read_exact(2))[0]
            elif length == 127:
                length = struct.unpack("!Q", self._read_exact(8))[0]
            if b2 & 0x80:
                mask = self._read_exact(4)
                raw = bytearray(self._read_exact(length))
                for i in range(length):
                    raw[i] ^= mask[i % 4]
                payload = bytes(raw)
            else:
                payload = self._read_exact(length)
            if opcode == 0x9:  # ping -> pong
                self._send_raw(0xA, payload)
                continue
            return opcode, payload

    def _send_raw(self, opcode: int, data: bytes) -> None:
        mask = os.urandom(4)
        n = len(data)
        hdr = bytearray([0x80 | opcode])
        if n < 126:
            hdr.append(0x80 | n)
        elif n < 65536:
            hdr.append(0x80 | 126)
            hdr.extend(struct.pack("!H", n))
        else:
            hdr.append(0x80 | 127)
            hdr.extend(struct.pack("!Q", n))
        hdr.extend(mask)
        masked = bytearray(data)
        for i in range(n):
            masked[i] ^= mask[i % 4]
        self._sock.sendall(bytes(hdr) + bytes(masked))

    def call(self, method: str, params: dict | None = None) -> dict:
        self._seq += 1
        cid = self._seq
        msg = json.dumps({"id": cid, "method": method, "params": params or {}}).encode("utf-8")
        self._send_raw(0x1, msg)
        while True:
            opcode, payload = self._recv_frame()
            if opcode == 0x8:
                raise RuntimeError("CDP closed")
            if opcode != 0x1:
                continue
            obj = json.loads(payload.decode("utf-8", errors="ignore"))
            if obj.get("id") == cid:
                if "error" in obj:
                    raise RuntimeError(f"CDP {method}: {obj['error']}")
                return obj.get("result") or {}
            if "method" in obj:
                self.events.append(obj)


def _eval_js(cdp: _CdpSocket, expr: str):
    res = cdp.call("Runtime.evaluate", {"expression": expr, "returnByValue": True})
    if "exceptionDetails" in res:
        raise RuntimeError(str(res["exceptionDetails"]))
    return (res.get("result") or {}).get("value")


def _ensure_vite(port: int | None) -> tuple[str, subprocess.Popen | None]:
    if port:
        return f"http://127.0.0.1:{port}", None
    p = _free_port()
    boot_js = (
        "import fs from 'node:fs';"
        "import os from 'node:os';"
        "import path from 'node:path';"
        "import { createServer } from 'vite';"
        "import react from '@vitejs/plugin-react';"
        "import tailwindcss from '@tailwindcss/vite';"
        "const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vite-cdp-'));"
        "const s = await createServer({ configFile: false, root: process.cwd(), cacheDir, "
        "plugins: [react(), tailwindcss()], optimizeDeps: { entries: ['index.html'] }, "
        f"server: {{ host: '127.0.0.1', port: {p}, strictPort: true }} }});"
        "const stop = async () => { try { await s.close(); } catch {} try { fs.rmSync(cacheDir, { recursive: true, force: true }); } catch {} process.exit(0); };"
        "process.on('SIGTERM', stop); process.on('SIGINT', stop);"
        "await s.listen();"
    )
    proc = subprocess.Popen(
        ["node", "--input-type=module", "-e", boot_js],
        cwd=str(ROOT),
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    deadline = time.time() + 20.0
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{p}/", timeout=1) as r:
                if r.status == 200:
                    return f"http://127.0.0.1:{p}", proc
        except Exception:
            time.sleep(0.25)
    proc.kill()
    raise RuntimeError("Vite dev server failed to start within 20s")


def _start_chrome(cdp_port: int, profile_dir: str) -> tuple[subprocess.Popen, _CdpSocket]:
    chrome = shutil.which("google-chrome-stable") or shutil.which("google-chrome")
    if not chrome:
        raise RuntimeError("google-chrome-stable not found")
    proc = subprocess.Popen(
        [
            chrome,
            "--headless=new",
            "--no-sandbox",
            "--disable-dev-shm-usage",
            "--enable-unsafe-swiftshader",
            "--use-gl=angle",
            "--use-angle=swiftshader",
            f"--remote-debugging-port={cdp_port}",
            f"--user-data-dir={profile_dir}",
            "about:blank",
        ],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    ws_url = ""
    deadline = time.time() + 15.0
    while time.time() < deadline:
        try:
            targets = json.loads(urllib.request.urlopen(f"http://127.0.0.1:{cdp_port}/json/list", timeout=1).read())
            for t in targets:
                if t.get("type") == "page" and t.get("webSocketDebuggerUrl"):
                    ws_url = t["webSocketDebuggerUrl"]
                    break
            if ws_url:
                break
        except Exception:
            time.sleep(0.2)
    if not ws_url:
        proc.kill()
        raise RuntimeError("Chrome CDP endpoint failed to respond")
    cdp = _CdpSocket(ws_url)
    cdp.call("Page.enable")
    cdp.call("Runtime.enable")
    return proc, cdp


def _check_route(
    cdp: _CdpSocket,
    url: str,
    *,
    width: int,
    height: int,
    wait_ready_attr: str,
    shot_path: Path | None,
    check_overflow: bool = False,
) -> list[str]:
    cdp.events.clear()
    cdp.call(
        "Emulation.setDeviceMetricsOverride",
        {"width": width, "height": height, "deviceScaleFactor": 1, "mobile": width <= 480},
    )
    cdp.call("Page.navigate", {"url": url})
    deadline = time.time() + 8.0
    state = {}
    while time.time() < deadline:
        state = _eval_js(
            cdp,
            f"""(() => {{
                const errEl = document.querySelector('[data-preview-error]');
                const ready = document.querySelector('{wait_ready_attr}');
                const root = document.getElementById('root');
                return {{
                    ready: !!ready,
                    domErr: errEl ? errEl.textContent : null,
                    winErr: window.__PREVIEW_ERROR__ || null,
                    h: document.documentElement?.scrollHeight || 0,
                    w: document.documentElement?.scrollWidth || 0,
                    textLen: (root?.innerText || '').trim().length,
                    graphics: document.querySelectorAll('canvas,svg').length,
                }};
            }})()""",
        ) or {}
        if state.get("domErr") or state.get("winErr") or state.get("ready"):
            break
        time.sleep(0.15)
    time.sleep(0.45)  # allow WebGL/RAF/effect mount settle
    state = _eval_js(
        cdp,
        f"""(() => {{
            const errEl = document.querySelector('[data-preview-error]');
            const ready = document.querySelector('{wait_ready_attr}');
            const root = document.getElementById('root');
            return {{
                ready: !!ready,
                domErr: errEl ? errEl.textContent : null,
                winErr: window.__PREVIEW_ERROR__ || null,
                h: document.documentElement?.scrollHeight || 0,
                w: document.documentElement?.scrollWidth || 0,
                textLen: (root?.innerText || '').trim().length,
                graphics: document.querySelectorAll('canvas,svg').length,
            }};
        }})()""",
    ) or state

    errs: list[str] = []
    for ev in cdp.events:
        if ev.get("method") == "Runtime.exceptionThrown":
            txt = ((ev.get("params") or {}).get("exceptionDetails") or {}).get("text") or "Uncaught JS exception"
            errs.append(f"JS_EXCEPTION: {txt}")
        elif ev.get("method") == "Runtime.consoleAPICalled" and (ev.get("params") or {}).get("type") == "error":
            args = [str(a.get("value") or a.get("description") or "") for a in (ev.get("params") or {}).get("args") or []]
            msg = " ".join(args)
            if "favicon" not in msg.lower():
                errs.append(f"CONSOLE_ERROR: {msg[:180]}")
    if state.get("domErr") or state.get("winErr"):
        errs.append(f"PREVIEW_ERROR: {state.get('domErr') or state.get('winErr')}")
    if not state.get("ready"):
        errs.append("TIMEOUT: component/app did not signal ready")
    if int(state.get("h") or 0) < 80 or (int(state.get("textLen") or 0) == 0 and int(state.get("graphics") or 0) == 0):
        errs.append(f"EMPTY_RENDER: h={state.get('h')} text={state.get('textLen')} graphics={state.get('graphics')}")
    if check_overflow and int(state.get("w") or 0) > width + 8:
        errs.append(f"MOBILE_OVERFLOW: scrollWidth={state.get('w')} > {width}")

    if shot_path is not None and not errs:
        shot_path.parent.mkdir(parents=True, exist_ok=True)
        shot = cdp.call("Page.captureScreenshot", {"format": "png"})
        shot_path.write_bytes(base64.b64decode(shot["data"]))
    return errs


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("components", nargs="*", help="Component TSX paths relative to repo root")
    ap.add_argument("--port", type=int, default=0, help="Existing Vite port to reuse")
    ap.add_argument("--verify-showcase", action="store_true")
    ap.add_argument("--verify-accepted", action="store_true")
    ap.add_argument("--no-screenshots", action="store_true")
    args = ap.parse_args()

    targets: list[str] = list(args.components)
    if args.verify_accepted:
        reg = json.loads((ROOT / "src/registry/components.json").read_text(encoding="utf-8"))
        for c in reg.get("components") or []:
            if isinstance(c, dict) and c.get("accepted") and float(c.get("total_score") or 0) >= 90 and c.get("source_path"):
                targets.append(str(c["source_path"]))

    if not targets and not args.verify_showcase:
        ap.print_help()
        return 2

    base_url, vite_proc = _ensure_vite(args.port or None)
    cdp_port = _free_port()
    tmp_profile = tempfile.mkdtemp(prefix="chrome-cdp-")
    chrome_proc = None
    cdp = None
    failures = 0
    try:
        chrome_proc, cdp = _start_chrome(cdp_port, tmp_profile)
        if args.verify_showcase:
            errs = _check_route(cdp, f"{base_url}/", width=1440, height=900, wait_ready_attr="main", shot_path=None)
            if errs:
                failures += 1
                print("FAIL SHOWCASE /:", "; ".join(errs))
            else:
                print("OK   SHOWCASE /")
        for rel in targets:
            norm = str(rel).lstrip("./")
            stem = Path(norm).stem
            url = f"{base_url}/?preview={urllib.parse.quote(norm)}"
            d_shot = None if args.no_screenshots else (ROOT / "qa/previews/desktop" / f"{stem}-desktop.png")
            m_shot = None if args.no_screenshots else (ROOT / "qa/previews/mobile" / f"{stem}-mobile.png")
            d_errs = _check_route(cdp, url, width=1440, height=900, wait_ready_attr='[data-preview-ready="true"]', shot_path=d_shot)
            m_errs = _check_route(cdp, url, width=390, height=844, wait_ready_attr='[data-preview-ready="true"]', shot_path=m_shot, check_overflow=True)
            all_errs = d_errs + [f"mobile:{e}" for e in m_errs]
            if all_errs:
                failures += 1
                print(f"FAIL {norm}: " + "; ".join(all_errs))
            else:
                print(f"OK   {norm}")
    finally:
        if cdp is not None:
            cdp.close()
        if chrome_proc is not None:
            chrome_proc.terminate()
            chrome_proc.wait(timeout=5)
        if vite_proc is not None:
            vite_proc.terminate()
            vite_proc.wait(timeout=5)
        shutil.rmtree(tmp_profile, ignore_errors=True)
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
