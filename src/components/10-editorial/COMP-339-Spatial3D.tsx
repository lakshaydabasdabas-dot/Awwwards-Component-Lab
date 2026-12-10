import { useState, useRef, useEffect, useCallback } from "react";
import { Box, RefreshCw, AlertCircle, CheckCircle, Loader2, ArrowLeft, ArrowRight, Box as Cube, Package, Maximize2, Minimize2 } from "lucide-react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { useInteractionMode, useScrollProgress } from "../../lib/interaction/modeContext";

/**
 * COMP-150 — 10-editorial · Spatial and 3D Interfaces
 * Three.js-powered spatial product showcase. A rotating 3D product in a cinematic
 * environment with lighting, materials, and interactive configuration (material,
 * emissive accent, rotation speed). Includes fallback canvas when WebGL unavailable.
 *
 * States: idle/loading/empty/error + full interactive 3D configuration.
 * Keyboard: Tab focus rings, Arrow keys to cycle materials/presets, Enter/Space confirm.
 * Motion: prefers-reduced-motion (pauses rotation, disables orbital auto-rotate).
 */
export default function Comp150Spatial3D() {
  const [status, setStatus] = useState<"idle" | "loading" | "empty" | "error">("idle");
  const [material, setMaterial] = useState<"chrome" | "matte" | "glass" | "neon">("chrome");
  const [accent, setAccent] = useState<"cyan" | "magenta" | "amber">("cyan");
  const [autoRotate, setAutoRotate] = useState(true);
  const [qty, setQty] = useState(1);
  const [inCart, setInCart] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [webglAvailable, setWebglAvailable] = useState<boolean | null>(null);

  const prices: Record<string, number> = { chrome: 1200, matte: 950, glass: 1450, neon: 1600 };
  const basePrice = prices[material];
  const total = basePrice * qty;

  const containerRef = useRef<HTMLDivElement>(null);
  const scrollWrapRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);

  const interactionMode = useInteractionMode();
  const isScrollMode = interactionMode === "scroll";
  const scrollProgress = useScrollProgress(scrollWrapRef, isScrollMode);
  const isScrollModeRef = useRef(isScrollMode);
  const scrollProgressRef = useRef(0);

  useEffect(() => {
    isScrollModeRef.current = isScrollMode;
    scrollProgressRef.current = scrollProgress;
    if (!isScrollMode) return;
    const mats: Array<"chrome" | "matte" | "glass" | "neon"> = ["chrome", "matte", "glass", "neon"];
    const idx = Math.min(mats.length - 1, Math.floor(scrollProgress * mats.length));
    setMaterial(mats[idx]);
  }, [isScrollMode, scrollProgress]);

  const handleAddToCart = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      await new Promise((r) => setTimeout(r, 600));
      setInCart(true);
      setStatus("idle");
    } catch {
      setStatus("error");
      setError("Spatial checkout failed. Retry.");
    }
  }, []);

  const handleRemove = useCallback(() => setInCart(false), []);

  const reducedMotion = useRef<boolean>(false);
  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = mql.matches;
    const h = () => { reducedMotion.current = mql.matches; };
    mql.addEventListener("change", h);
    return () => mql.removeEventListener("change", h);
  }, []);

  // Detect WebGL support
  useEffect(() => {
    const canvas = document.createElement("canvas");
    setWebglAvailable(!!(
      window.WebGLRenderingContext &&
      // <----INSERT YOUR SHADER / VISUAL EFFECT----->
      (canvas.getContext("webgl") || canvas.getContext("experimental-webgl"))
    ));
  }, []);

  const materialRef = useRef(material);
  materialRef.current = material;
  const accentRef = useRef(accent);
  accentRef.current = accent;
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  const pointerTargetRef = useRef({ x: 0.5, y: 0.5, active: false });
  const smoothPointerRef = useRef({ x: 0.5, y: 0.5 });

  // Three.js scene
  useEffect(() => {
    if (status === "loading" || status === "empty" || status === "error") return;
    if (!webglAvailable || !containerRef.current) return;

    const el = containerRef.current;
    while (el.firstChild) {
      el.removeChild(el.firstChild);
    }

    const w = el.clientWidth || 520;
    const h = el.clientHeight || 560;
    // <----3D-DESIGN OF YOUR CHOICE----->
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050507);
    scene.fog = new THREE.FogExp2(0x050507, 0.02);

    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
    camera.position.set(0, 1.5, 5);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.enableZoom = !isScrollModeRef.current;
    controls.autoRotate = autoRotateRef.current && !reducedMotion.current;
    controls.autoRotateSpeed = 1.5;
    controls.minDistance = 2.5;
    controls.maxDistance = 12;

    // Lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.4);
    keyLight.position.set(3, 5, 4);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(0x22d3ee, 1.8, 12);
    fillLight.position.set(-3, 1, 3);
    scene.add(fillLight);

    const rimLight = new THREE.SpotLight(0xff00ff, 3, 20, 0.5, 0.5, 1);
    rimLight.position.set(0, 4, -4);
    scene.add(rimLight);

    // Product group
    // <----3D-DESIGN OF YOUR CHOICE----->
    const product = new THREE.Group();
    scene.add(product);

    // Base pedestal
    // <----3D-DESIGN OF YOUR CHOICE----->
    const pedestalGeo = new THREE.CylinderGeometry(0.9, 0.9, 0.12, 32);
    const pedestalMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.8, metalness: 0.2 });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.56;
    pedestal.receiveShadow = true;
    product.add(pedestal);

    // Main geometry (procedural product-like form)
    // <----3D-DESIGN OF YOUR CHOICE----->
    const geo = new THREE.TorusKnotGeometry(0.55, 0.22, 100, 16);
    const knotMat = new THREE.MeshStandardMaterial({ roughness: 0.15, metalness: 1.0, color: 0xffffff });
    const mesh = new THREE.Mesh(geo, knotMat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    product.add(mesh);

    // Accent ring
    const accentColors: Record<string, number> = { cyan: 0x22d3ee, magenta: 0xff00ff, amber: 0xf59e0b };
    // <----3D-DESIGN OF YOUR CHOICE----->
    const ringGeo = new THREE.TorusGeometry(0.85, 0.018, 16, 64);
    const ringMat = new THREE.MeshStandardMaterial({ color: accentColors[accentRef.current], emissive: accentColors[accentRef.current], emissiveIntensity: 1.5 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.5;
    product.add(ring);

    const applyMaterialState = () => {
      const m = materialRef.current;
      knotMat.transparent = false;
      knotMat.opacity = 1;
      knotMat.emissive.setHex(0x000000);
      knotMat.emissiveIntensity = 0;
      if (m === "chrome") {
        knotMat.color.setHex(0xffffff);
        knotMat.metalness = 1;
        knotMat.roughness = 0.15;
      } else if (m === "matte") {
        knotMat.color.setHex(0xeeeeee);
        knotMat.metalness = 0.1;
        knotMat.roughness = 0.85;
      } else if (m === "glass") {
        knotMat.color.setHex(0xe0f7fa);
        knotMat.metalness = 0.1;
        knotMat.roughness = 0.05;
        knotMat.transparent = true;
        knotMat.opacity = 0.65;
      } else if (m === "neon") {
        knotMat.color.setHex(0x00ffff);
        knotMat.metalness = 0.2;
        knotMat.roughness = 0.1;
        knotMat.emissive.setHex(0x00ffff);
        knotMat.emissiveIntensity = 0.8;
      }
      knotMat.needsUpdate = true;
      const ac = accentColors[accentRef.current] ?? 0x22d3ee;
      ringMat.color.setHex(ac);
      ringMat.emissive.setHex(ac);
      controls.autoRotate = autoRotateRef.current && !reducedMotion.current;
    };
    applyMaterialState();

    // Floor
    // <----3D-DESIGN OF YOUR CHOICE----->
    const floorGeo = new THREE.PlaneGeometry(40, 40);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x08080c, roughness: 0.9, metalness: 0.1 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.62;
    floor.receiveShadow = true;
    scene.add(floor);

    // Grid helper
    // <----3D-DESIGN OF YOUR CHOICE----->
    const grid = new THREE.GridHelper(40, 40, 0x22d3ee, 0x111111);
    grid.position.y = -0.61;
    (grid.material as THREE.Material).transparent = true;
    (grid.material as THREE.Material).opacity = 0.15;
    scene.add(grid);

    // Resize handler
    const onResize = () => {
      if (!el) return;
      const nw = el.clientWidth || 520;
      const nh = el.clientHeight || 560;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };
    window.addEventListener("resize", onResize);

    // Animate
    let disposed = false;
    let lastMat = materialRef.current;
    let lastAcc = accentRef.current;
    let lastAuto = autoRotateRef.current;
    let spinY = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      if (disposed || renderer.getContext().isContextLost()) return;
      rafRef.current = requestAnimationFrame(animate);
      if (lastMat !== materialRef.current || lastAcc !== accentRef.current || lastAuto !== autoRotateRef.current) {
        applyMaterialState();
        lastMat = materialRef.current;
        lastAcc = accentRef.current;
        lastAuto = autoRotateRef.current;
      }
      controls.enableZoom = !isScrollModeRef.current;
      const t = clock.getElapsedTime();
      const spin = autoRotateRef.current && !reducedMotion.current ? 0.008 : 0;
      spinY += spin;
      const pt = pointerTargetRef.current;
      const sp = smoothPointerRef.current;
      const tx = pt.active ? pt.x : 0.5;
      const ty = pt.active ? pt.y : 0.5;
      sp.x += (tx - sp.x) * 0.08;
      sp.y += (ty - sp.y) * 0.08;
      const px = reducedMotion.current ? 0 : sp.x - 0.5;
      const py = reducedMotion.current ? 0 : sp.y - 0.5;

      if (isScrollModeRef.current) {
        const sProg = scrollProgressRef.current;
        const angle = sProg * Math.PI * 2;
        const radius = 5.0 - Math.sin(sProg * Math.PI) * 1.1;
        camera.position.set(
          Math.sin(angle) * radius * 0.65,
          1.35 + (sProg - 0.5) * 1.4,
          Math.cos(angle) * radius
        );
        camera.lookAt(0, 0, 0);
        product.rotation.y = angle * 0.8 + t * 0.25;
        product.rotation.x = Math.sin(sProg * Math.PI) * 0.3;
      } else {
        product.rotation.y = spinY + px * 0.65;
        product.rotation.x = py * 0.35;
      }
      fillLight.position.set(-3 + px * 3.5, 1 - py * 2.5, 3);
      rimLight.position.set(px * 3, 4 - py * 2, -4);
      ring.rotation.z += autoRotateRef.current && !reducedMotion.current ? -0.005 : 0;
      ring.material.emissiveIntensity = 1.1 + Math.sin(t * 2) * 0.4;
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      window.removeEventListener("resize", onResize);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      controls.dispose();
      pedestalGeo.dispose();
      pedestalMat.dispose();
      geo.dispose();
      knotMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      grid.geometry.dispose();
      if (Array.isArray(grid.material)) grid.material.forEach((m) => m.dispose());
      else grid.material.dispose();
      renderer.dispose();
      while (el.firstChild) {
        el.removeChild(el.firstChild);
      }
    };
  }, [status, webglAvailable]);

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent, kind: "material" | "accent") => {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        if (kind === "material") setMaterial((m) => (m === "neon" ? "chrome" : m === "glass" ? "neon" : m === "matte" ? "glass" : "matte"));
        if (kind === "accent") setAccent((a) => (a === "amber" ? "cyan" : a === "magenta" ? "amber" : "magenta"));
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        if (kind === "material") setMaterial((m) => (m === "chrome" ? "neon" : m === "matte" ? "chrome" : m === "glass" ? "matte" : "glass"));
        if (kind === "accent") setAccent((a) => (a === "cyan" ? "amber" : a === "magenta" ? "cyan" : "magenta"));
      }
    },
    []
  );

  const emptyContent = (
    <section className="flex flex-col items-center justify-center min-h-[500px] rounded-[2rem] p-8 border-2 border-dashed border-[#ffffff]/10 bg-[#000000]/20 text-center">
      <AlertCircle className="mx-auto mb-6 w-12 h-12 text-[#ffffff]/20" aria-hidden="true" />
      <h3 className="text-2xl font-semibold text-[#fafafa] tracking-tight">Spatial engine offline</h3>
      <p className="mt-2 text-[#9ca3af] max-w-sm mx-auto">WebGL context unavailable or scene data could not load.</p>
      <button
        onClick={() => setStatus("idle")}
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#22d3ee] px-7 py-2.5 text-[#000000] font-semibold shadow-lg shadow-[#22d3ee]/40 hover:bg-[#67e8f9] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee]"
      >
        <RefreshCw className="w-4 h-4" /> Reinitialize
      </button>
    </section>
  );

  const errorContent = (
    <section className="flex flex-col items-center justify-center min-h-[500px] rounded-[2rem] p-8 border-2 border-dashed border-[#ffffff]/10 bg-[#000000]/20 text-center">
      <AlertCircle className="mx-auto mb-6 w-12 h-12 text-[#f87171]/30" aria-hidden="true" />
      <h3 className="text-2xl font-semibold text-[#fafafa] tracking-tight">Render failed</h3>
      <p className="mt-2 text-[#9ca3af] max-w-sm mx-auto">{error}</p>
      <button
        onClick={() => { setStatus("idle"); setError(null); }}
        className="mt-8 inline-flex items-center gap-2 rounded-full bg-[#22d3ee] px-7 py-2.5 text-[#000000] font-semibold shadow-lg shadow-[#22d3ee]/40 hover:bg-[#67e8f9] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee]"
      >
        Retry render
      </button>
    </section>
  );

  const loadingContent = (
    <section className="flex flex-col items-center justify-center min-h-[500px] rounded-[2rem] p-8 border-2 border-dashed border-[#ffffff]/10 bg-[#000000]/20 text-center">
      <Loader2 className="mx-auto mb-6 w-10 h-10 animate-spin text-[#22d3ee]" aria-label="Loading" />
      <h3 className="text-2xl font-semibold text-[#fafafa] tracking-tight">Initializing spatial scene</h3>
      <p className="mt-2 text-[#9ca3af]">Building WebGL context…</p>
    </section>
  );

  const body = (
    <section className="relative min-h-[700px] rounded-[3rem] border border-[#ffffff]/8 bg-[#050507] p-8 md:p-12 overflow-hidden">
      <div className="absolute inset-0 -z-10 opacity-30" aria-hidden="true">
        <div className="w-[500px] h-[500px] rounded-full bg-[#22d3ee]/15 blur-[120px] -top-24 -left-24 animate-pulse" />
        <div className="w-[500px] h-[500px] rounded-full bg-[#ff00ff]/15 blur-[120px] -bottom-24 -right-24 animate-pulse" style={{ animationDelay: "2s" }} />
      </div>

      <div className="flex flex-col lg:flex-row gap-10 h-full">
        {/* 3D Canvas */}
        <div className="flex-1 relative min-h-[560px] rounded-[2rem] border border-[#ffffff]/10 bg-[#020204] overflow-hidden shadow-2xl group flex items-center justify-center">
          <div ref={containerRef} className="w-full h-full" />
          {/* Overlay hints */}
          <div className="absolute top-6 left-6 flex flex-col gap-2">
            <span className="text-[10px] uppercase tracking-widest text-[#22d3ee]/70 font-mono font-bold">SPATIAL VIEW</span>
            <span className="text-xs text-[#9ca3af]">Orbit: click-drag · Zoom: scroll</span>
          </div>
          <div className="absolute bottom-6 right-6 flex flex-col gap-2 items-end">
            <button
              onClick={() => setAutoRotate((a) => !a)}
              aria-pressed={autoRotate}
              title="Toggle auto-rotate"
              className="w-10 h-10 rounded-lg border border-[#ffffff]/10 bg-[#000000]/60 flex items-center justify-center text-[#9ca3af] hover:text-[#fafafa] hover:border-[#ffffff]/40 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22d3ee]"
            >
              {autoRotate ? <PauseIcon /> : <PlayIcon />}
            </button>
          </div>
        </div>

        {/* Controls */}
        <div className="flex-1 flex flex-col gap-7">
          <div className="flex flex-col gap-3">
            <div className="flex items-center gap-3">
              <Cube className={`w-5 h-5 text-[#22d3ee]`} />
              <div>
                <h2 className="text-3xl md:text-4xl font-bold text-[#fafafa] tracking-tight leading-tight">Spatial artifact</h2>
                <p className="text-[#9ca3af] leading-relaxed">Interactive 3D product showcase with real-time material configuration.</p>
              </div>
            </div>
          </div>

          {/* Material */}
          <fieldset className="border border-[#ffffff]/10 rounded-2xl p-5 bg-[#020204]/60 backdrop-blur-sm">
            <legend className="px-2 text-[#9ca3af] text-xs uppercase tracking-widest font-mono font-bold">Surface material</legend>
            <div className="flex flex-wrap gap-3 mt-4">
              {[
                ["chrome","Mirror chrome"] as [string,string],
                ["matte","Satin matte"] as [string,string],
                ["glass","Clear glass"] as [string,string],
                ["neon","Neon emission"] as [string,string]
              ].map(([key,label]) => {
                const matCls = material === key
                  ? `bg-[#22d3ee]/10 border-[#22d3ee] text-[#22d3ee]`
                  : `border-[#ffffff]/10 text-[#6b7280] hover:border-[#ffffff]/30 hover:text-[#fafafa]`;
                return (
                <button
                  key={key}
                  onClick={() => setMaterial(key as any)}
                  role="radio"
                  aria-checked={material === key}
                  onKeyDown={(e) => handleKeyDown(e, "material")}
                  className={`flex-1 min-w-[72px] border rounded-xl px-4 py-3 text-xs font-mono uppercase tracking-widest transition-all focus-visible:outline-none focus-visible:ring-2 ${matCls}`}
                >
                  {label}
                </button>
                );
              })}
            </div>
          </fieldset>

          {/* Accent */}
          <fieldset className="border border-[#ffffff]/10 rounded-2xl p-5 bg-[#020204]/60 backdrop-blur-sm">
            <legend className="px-2 text-[#9ca3af] text-xs uppercase tracking-widest font-mono font-bold">Accent ring</legend>
            <div className="flex gap-3 mt-4">
              {[
                ["cyan","#22d3ee"] as [string,string],
                ["magenta","#ff00ff"] as [string,string],
                ["amber","#f59e0b"] as [string,string]
              ].map(([key,hex]) => {
                const accCls = accent === key ? "ring-2 ring-offset-2 ring-offset-black ring-[#ffffff]" : "";
                return (
                <button
                  key={key}
                  onClick={() => setAccent(key as any)}
                  role="radio"
                  aria-checked={accent === key}
                  onKeyDown={(e) => handleKeyDown(e, "accent")}
                  className={`w-10 h-10 rounded-full border shrink-0 transition-all focus-visible:outline-none focus-visible:ring-2 ${accCls}`}
                  style={{ backgroundColor: hex }}
                >
                  <div className={`w-4 h-4 rounded-full border border-white/40 mx-auto ${accent === key ? "bg-white" : "bg-transparent"}`} />
                </button>
                );
              })}
            </div>
          </fieldset>

          {/* Auto rotate toggle */}
          <div className="flex items-center justify-between border-t border-[#ffffff]/10 pt-4">
            <div className="flex items-center gap-3">
              <Package className={`w-4 h-4 ${autoRotate ? "text-[#22d3ee] animate-spin" : "text-[#6b7280]"}`} />
              <div>
                <div className="text-xs font-mono text-[#9ca3af] uppercase tracking-widest">Auto-rotate</div>
                <div className="text-[10px] text-[#4b5563]">Cinematic orbit</div>
              </div>
              <button
                onClick={() => setAutoRotate((a) => !a)}
                role="switch"
                aria-checked={autoRotate}
                className={`relative inline-block w-12 h-6 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 ${autoRotate ? "bg-[#22d3ee]" : "bg-[#374151]"}`}
              >
                <span className={`block h-4 w-4 rounded-full bg-white transition-transform absolute ${autoRotate ? "translate-x-7" : "translate-x-1"} top-1`} />
              </button>
            </div>
            <span className="text-xs font-mono text-[#9ca3af]">{reducedMotion.current ? "Reduced motion" : "60fps"}</span>
          </div>

          {/* Quantity + total */}
          <div className="flex items-center justify-between border-t border-[#ffffff]/10 pt-4">
            <div className="flex flex-col gap-1">
              <label className="text-[#9ca3af] font-mono text-xs uppercase tracking-widest">Quantity</label>
              <div className="flex items-center gap-1 border border-[#ffffff]/10 rounded-xl bg-[#020204]">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 flex items-center justify-center text-[#9ca3af] hover:text-[#fafafa] transition-colors"
                  aria-label="Decrease quantity"
                >
                  <ArrowLeft className="w-3 h-3" />
                </button>
                <span className="w-8 text-center font-mono text-[#fafafa]">{qty}</span>
                <button
                  onClick={() => setQty((q) => q + 1)}
                  className="w-8 h-8 flex items-center justify-center text-[#9ca3af] hover:text-[#fafafa] transition-colors"
                  aria-label="Increase quantity"
                >
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[#9ca3af] font-mono text-xs uppercase tracking-widest">Total</div>
              <div className="text-2xl font-bold text-[#fafafa]">${total.toLocaleString()}</div>
            </div>
          </div>

          <button
            onClick={handleAddToCart}
            disabled={status === "loading"}
            className={`w-full inline-flex items-center justify-center rounded-2xl py-4 font-bold text-[15px] tracking-wide transition-all focus-visible:outline-none focus-visible:ring-2 shadow-[0_0_20px_rgba(34,211,238,0.25)] ${inCart
              ? "bg-[#10b981] text-[#000000] hover:bg-[#34d399]"
              : "bg-[#22d3ee] text-[#000000] hover:bg-[#67e8f9]"
            } ${status === "loading" ? "opacity-60 cursor-not-allowed" : ""}`}
          >
            {status === "loading" ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : inCart ? (
              <>
                <CheckCircle className="w-4 h-4 mr-2" /> Acquired
              </>
            ) : (
              <>
                <Maximize2 className="w-4 h-4 mr-2" /> Acquire artifact
              </>
            )}
          </button>
          {status === "error" && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-[#f87171]/10 border border-[#f87171]/20 px-3 py-2 text-sm text-[#fca5a5] font-mono">
              <AlertCircle className="w-4 h-4" /> {error}
            </div>
          )}
        </div>
      </div>

      {/* WebGL unavailable fallback notice */}
      {webglAvailable === false && (
        <div className="mt-6 rounded-xl bg-[#f87171]/10 border border-[#f87171]/20 px-4 py-3 text-sm font-mono text-[#fca5a5]">
          <AlertCircle className="w-4 h-4 mr-2 inline" /> WebGL not available in this browser — 3D scene disabled.
        </div>
      )}
    </section>
  );

  const renderBody = () => {
    if (status === "loading") return loadingContent;
    if (status === "empty") return emptyContent;
    if (status === "error") return errorContent;
    return body;
  };

  const updatePointer = (el: HTMLElement, clientX: number, clientY: number) => {
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    pointerTargetRef.current.x = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    pointerTargetRef.current.y = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
    pointerTargetRef.current.active = true;
  };
  const resetPointer = () => {
    pointerTargetRef.current.active = false;
  };

  return (
    <div
      ref={scrollWrapRef}
      className={isScrollMode ? "relative min-h-[250vh] w-full overflow-x-clip bg-[#050507]" : "relative w-full"}
    >
      <section
        className={`${
          isScrollMode
            ? "sticky top-0 h-[calc(100vh-5.5rem)] min-h-[640px] py-4 overflow-hidden flex items-center"
            : "min-h-screen py-10"
        } bg-[#050507] text-[#fafafa] px-4 md:px-8 w-full`}
        onPointerMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
        onMouseMove={(e) => updatePointer(e.currentTarget, e.clientX, e.clientY)}
        onPointerLeave={resetPointer}
        onMouseLeave={resetPointer}
      >
        <div className="max-w-5xl w-full mx-auto">
          <nav className={`flex items-center gap-2 ${isScrollMode ? "mb-4" : "mb-8"}`}>
            <button className="inline-flex items-center gap-2 text-[#9ca3af] font-mono text-xs hover:text-[#fafafa] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#22d3ee]">
              <ArrowLeft className="w-3 h-3 mr-1" /> Back to collection
            </button>
            <span className="w-px h-3 bg-[#ffffff]/10 self-stretch" />
            <span className="text-xs font-mono text-[#9ca3af]">Spatial · 3D editorial showcase</span>
          </nav>
          {renderBody()}
        </div>
      </section>
    </div>
  );
}

function PauseIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
  );
}
function PlayIcon() {
  return (
    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
  );
}
