// 토스 번들에 필요한 정적 파일만 저장소 루트 public/ 에서 toss/public/ 으로 복사한다.
// (루트 public/ 은 Flip 등 75MB가 넘어서 통째로 넣지 않는다)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const tossDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const rootPublic = path.resolve(tossDir, "..", "public");
const outPublic = path.join(tossDir, "public");

const entries = [
  "assets/artworks",
  "assets/fonts/RiaSans-ExtraBold.woff2",
  "assets/mix/mix-edit-hero.mp4",
  "assets/mix/mix-edit-hero-poster.webp",
  "assets/mix/mix-loading-fast.mp4",
];

fs.rmSync(outPublic, { recursive: true, force: true });
for (const entry of entries) {
  const from = path.join(rootPublic, entry);
  const to = path.join(outPublic, entry);
  if (!fs.existsSync(from)) throw new Error(`missing asset: public/${entry}`);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.cpSync(from, to, { recursive: true });
}
console.log(`synced ${entries.length} asset entries into toss/public`);
