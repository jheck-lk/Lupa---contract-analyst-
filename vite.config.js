import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// O site fica em site/ e é montado em build/, que a Cloudflare serve (ver wrangler.toml).
// "npm run dev:site" abre o site com recarga automática e manda /api para o Worker local (porta 8787).
export default defineConfig({
  root: "site",
  plugins: [react()],
  build: { outDir: "../build", emptyOutDir: true },
  server: { proxy: { "/api": "http://127.0.0.1:8787" } }
});
