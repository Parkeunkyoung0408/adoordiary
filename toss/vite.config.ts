import path from "node:path";
import { fileURLToPath } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const tossDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(tossDir, "..");
const shim = (file: string) => path.join(tossDir, "src/shims", file);

// 웹(Next.js)의 app/components/mix 코드를 그대로 가져다 쓰고,
// Next 전용 모듈만 토스용 대체 코드(shim)로 바꿔 끼운다.
export default defineConfig({
  root: tossDir,
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: [
      { find: "@platform", replacement: path.join(tossDir, "src/platform.ts") },
      { find: /^@\//, replacement: `${repoRoot}/` },
      { find: "next/navigation", replacement: shim("next-navigation.ts") },
      { find: "next/link", replacement: shim("next-link.tsx") },
      { find: "next/image", replacement: shim("next-image.tsx") },
      { find: "@vercel/analytics", replacement: shim("vercel-analytics.ts") },
    ],
    dedupe: ["react", "react-dom"],
  },
  server: { host: "0.0.0.0", port: 5173 },
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      onwarn(warning, warn) {
        // 공유 코드의 "use client" 지시문은 Vite에서 의미가 없으니 경고만 숨긴다
        if (warning.code === "MODULE_LEVEL_DIRECTIVE") return;
        warn(warning);
      },
    },
  },
});
