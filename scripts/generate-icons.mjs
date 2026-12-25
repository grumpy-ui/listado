// Generates the PWA and Apple touch icons from public/icon.svg.
// Run with: npm run icons
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pub = (name) => path.join(root, "public", name);
const PAPER = "#FAF6EC";

const source = await readFile(pub("icon.svg"), "utf8");

// Maskable: shrink only the ink mark around the center so it stays well
// inside Android's safe zone (a circle of 40% radius). Paper and ruled
// lines stay full-bleed, since masks may crop them.
const maskable = source.replace(
  '<g id="mark"',
  '<g id="mark" transform="translate(256 256) scale(0.72) translate(-256 -256)"'
);
if (maskable === source) throw new Error('icon.svg needs a <g id="mark"> group');

const outputs = [
  { file: "icon-192.png", size: 192, svg: source },
  { file: "icon-512.png", size: 512, svg: source },
  { file: "icon-maskable-512.png", size: 512, svg: maskable },
  { file: "apple-touch-icon.png", size: 180, svg: source },
];

for (const { file, size, svg } of outputs) {
  await sharp(Buffer.from(svg), { density: 72 * (size / 512) * 4 })
    .resize(size, size)
    .flatten({ background: PAPER }) // opaque, no alpha
    .removeAlpha()
    .png({ compressionLevel: 9 })
    .toFile(pub(file));
  console.log(`public/${file} (${size}x${size})`);
}
