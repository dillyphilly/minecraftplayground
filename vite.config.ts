import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  // The repository name, because the site lives at <user>.github.io/minecraftplayground/
  base: "/minecraftplayground/",
  // three.js is one big file, loaded only for the 3D view.
  build: { chunkSizeWarningLimit: 600 },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["logo.svg", "icon.svg", "apple-touch-icon.png"],
      workbox: {
        globIgnores: ["share.png"],
        globPatterns: ["index.html", "**/*.{js,css,png,svg}", "**/*-latin-wght-normal-*.woff2"],
      },
      manifest: {
        name: "Minecraft Playground",
        short_name: "MC Playground",
        description: "Block-by-block plans for circles, domes and pictures in Minecraft",
        display: "standalone",
        background_color: "#DDE6EA",
        theme_color: "#17303B",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
    }),
  ],
});
