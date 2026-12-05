import { defineConfig } from "vite";

const releaseId = "master-local-2.0.7";

export default defineConfig({
  base: process.env.VITE_BASE || `/master/releases/${releaseId}/`,
  define: { __APP_VERSION__: JSON.stringify("master-local-2.0.7") },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    proxy: {
      "/api": { target: "http://127.0.0.1:3010", changeOrigin: false },
      "/up": { target: "http://127.0.0.1:3010", changeOrigin: false },
    },
  },
  preview: { host: "127.0.0.1", port: 4173, strictPort: true },
  // Each local build gets a distinct output directory. Never clear an older
  // release or the commercial frontend's public directory during a build.
  build: { outDir: process.env.VITE_OUT_DIR || `dist-${releaseId}`, sourcemap: true, emptyOutDir: true },
});
