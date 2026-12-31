// Builds the texture atlas, icons and sample picture. Run after changing anything in assets/.
import { readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const root = new URL("../", import.meta.url);
const path = (p) => new URL(p, root).pathname;
const TILE = 16;
const COLUMNS = 16; // keep in step with src/plan/atlas.ts

const { blocks } = JSON.parse(await readFile(path("src/core/blocks.data.json"), "utf8"));
await sharp({
  create: {
    width: COLUMNS * TILE,
    height: Math.ceil(blocks.length / COLUMNS) * TILE,
    channels: 4,
    background: "#0000",
  },
})
  .composite(
    blocks.map(({ id }, i) => ({
      input: path(`assets/blocks/${id}.png`),
      left: (i % COLUMNS) * TILE,
      top: Math.floor(i / COLUMNS) * TILE,
    })),
  )
  .png({ compressionLevel: 9 })
  .toFile(path("src/plan/atlas.png"));

const logo = await readFile(path("assets/logo.svg"));
await writeFile(path("public/logo.svg"), logo);
for (const [name, size] of [["icon-192", 192], ["icon-512", 512], ["apple-touch-icon", 180]]) {
  await sharp(logo, { density: 72 * (size / 14) }).resize(size, size, { kernel: "nearest" }).png().toFile(path(`public/${name}.png`));
}

const sample = await readFile(path("assets/sample.svg"));
await sharp(sample, { density: 600 }).resize(384, 384).png({ palette: true }).toFile(path("src/tools/sample.png"));
