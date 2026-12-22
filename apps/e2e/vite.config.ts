import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    // Extensions let `moduleResolution: nodenext` type the generated route tree.
    tanstackStart({ router: { addExtensions: true } }),
    viteReact(),
  ],
});
