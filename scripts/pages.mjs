// GitHub Pages serves files, not routes: give each page its own HTML file so
// links and refreshes work, plus a 404 page that opens the app.
import { readFile, writeFile } from "node:fs/promises";

const dist = new URL("../dist/", import.meta.url);
const html = await readFile(new URL("index.html", dist), "utf8");
const titles = { circle: "Circles", dome: "Domes", image: "Pictures", feedback: "Feedback" };

for (const [name, title] of Object.entries(titles)) {
  await writeFile(
    new URL(`${name}.html`, dist),
    html.replace(/<title>.*<\/title>/, `<title>${title} | Minecraft Playground</title>`),
  );
}
await writeFile(new URL("404.html", dist), html);
