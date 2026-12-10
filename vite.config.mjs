import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

function copyQaPreviewsPlugin() {
  const srcQa = path.resolve(process.cwd(), "qa/previews");
  const distQa = path.resolve(process.cwd(), "dist/qa/previews");
  return {
    name: "copy-qa-previews",
    configureServer(server) {
      server.middlewares.use("/qa/previews", (req, res, next) => {
        const rel = decodeURIComponent((req.url || "").split("?")[0]).replace(/^\/+/, "");
        const fp = path.resolve(srcQa, rel);
        if (!fp.startsWith(srcQa + path.sep) || !fs.existsSync(fp) || !fs.statSync(fp).isFile()) {
          next();
          return;
        }
        res.setHeader("Content-Type", fp.endsWith(".png") ? "image/png" : "application/octet-stream");
        fs.createReadStream(fp).pipe(res);
      });
    },
    closeBundle() {
      if (fs.existsSync(srcQa)) {
        fs.cpSync(srcQa, distQa, { recursive: true, force: true });
      }
    },
  };
}

export default defineConfig({
  cacheDir: path.join(os.tmpdir(), `vite-awwwards-${process.getuid?.() ?? "u"}`),
  plugins: [react(), tailwindcss(), copyQaPreviewsPlugin()],
  optimizeDeps: {
    entries: ["index.html"],
  },
  server: {
    watch: {
      ignored: ["**/reports/**", "**/.ai-studio-runs/**", "**/qa/**", "**/docs/**"],
    },
  },
});
