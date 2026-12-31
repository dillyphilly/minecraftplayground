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

// The header logo has a light frame so it shows on the dark bar. Phones and
// browser tabs round off their own icons, so those get the art edge to edge.
const logo = await readFile(path("assets/logo.svg"), "utf8");
await writeFile(path("public/logo.svg"), logo);
const icon = logo
  .replace('viewBox="-1 -1 14 14"', 'viewBox="0 0 12 12"')
  .replace(/<path fill="#F3F8FA"[^>]*\/>/, "");
await writeFile(path("public/icon.svg"), icon);

const render = (size) =>
  sharp(Buffer.from(icon), { density: 72 * Math.ceil(size / 12) })
    .resize(size, size, { kernel: "nearest" })
    .flatten({ background: "#17303B" });
for (const [name, size] of [["icon-192", 192], ["icon-512", 512], ["apple-touch-icon", 180]]) {
  await render(size).png().toFile(path(`public/${name}.png`));
}

// The wide picture shown when the link is shared.
await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#17303B" } })
  .composite([{ input: await render(624).png().toBuffer(), left: 288, top: 3 }])
  .png()
  .toFile(path("public/share.png"));

const sample = await readFile(path("assets/sample.svg"));
await sharp(sample, { density: 600 }).resize(384, 384).png({ palette: true }).toFile(path("src/tools/sample.png"));
