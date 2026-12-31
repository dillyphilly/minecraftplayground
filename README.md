<img src="assets/logo.svg" width="72" alt="">

# Minecraft Playground

Block-by-block plans for circles, domes and pictures in Minecraft.

**https://dillyphilly.github.io/minecraftplayground/**

- **Circles** up to 256 blocks across.
- **Domes** up to 128 blocks across, with a plan for each level and a 3D view.
- **Pictures** matched to 222 blocks, with a shopping list and material filters.

"Save build" keeps a plan, its picture and filters, and your place in it under My builds on the home page. Builds are stored in the browser, on that device only.

Every plan has a "Build it" view that walks you through it one row or column at a time and remembers where you stopped. It installs to a phone's home screen and works offline. Pictures never leave the device.

## Run it

Needs Node 22 or later.

```sh
npm install
npm run dev
npm test
npm run build
```

Pushing to `main` tests, builds and deploys to GitHub Pages. In the repository's settings, Pages must use "GitHub Actions" as its source. If the repository is renamed, change `base` in `vite.config.ts`.

## How it fits together

| Folder | What's in it |
| --- | --- |
| `src/core` | Shapes, colour matching and build steps. Plain TypeScript with no browser code. |
| `src/plan` | Draws any plan to a canvas, plus the magnifier and the block texture sheet. |
| `src/tools` | One screen per tool. |
| `src/ui`, `src/lib` | Shared controls and hooks. |
| `assets` | Source art. Run `npm run assets` after changing it. |

`tests/original.test.ts` checks shapes, block counts, build steps and colour matches against output recorded from the first version, [drphilllips/minecraft-playground](https://github.com/drphilllips/minecraft-playground).

Not an official Minecraft product. Not approved by or associated with Mojang or Microsoft.

## Feedback form

The form posts to a small Cloudflare Worker in `feedback-worker/`, which emails it through Email Routing on dillyphilly.dev. In Cloudflare, connect this repository to a Worker named `minecraft-playground-feedback` with `feedback-worker` as its root directory, then add a secret named `CONTACT_TO` set to a verified Email Routing destination address.
