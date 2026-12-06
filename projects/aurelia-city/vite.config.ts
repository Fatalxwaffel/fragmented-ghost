import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "/apps/aurelia-city/",
  plugins: [react()],
  build: {
    outDir: "../../apps/aurelia-city",
    emptyOutDir: true,
    target: "es2022",
  },
});
