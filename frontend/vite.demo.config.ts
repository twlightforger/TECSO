import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

// Builds the hosted demo as one self-contained HTML file with an in-browser API.
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  define: { "import.meta.env.VITE_DEMO": "true" },
  build: { outDir: "dist-demo", emptyOutDir: true, rollupOptions: { input: "index.demo.html" } },
});
