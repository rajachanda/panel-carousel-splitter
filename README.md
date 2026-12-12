# Panel — Carousel Image Splitter

A lightweight, browser-only image splitter. Images are processed on your device and are never sent to a server.

## Layout shortcuts

- **Instagram carousel:** Make a seamless panorama in 4:5 (1080 × 1350), 3:4 (1080 × 1440), square (1080 × 1080), or landscape (1080 × 566) slides. Choose 2–20 slides and preview how the source will be cropped or fitted.
- **Instagram profile grid:** Split into a 3-column, 3:4 tile grid with 1–4 rows. Files are numbered in posting order and the ZIP includes an upload guide.
- **Custom split:** Keep the source pixels and split horizontally or vertically into 2–50 pieces.

The carousel limit is 20 slides when posting in Instagram; some third-party schedulers support fewer. Check the limit in your chosen posting workflow.

The app opens with the common Instagram 4:5 portrait carousel preset and 3 slides selected. No image is preloaded.

## Research references

- [Adly Instagram carousel splitter](https://getadly.com/en/tools/instagram-carousel-splitter/) shows common 4:5, 1:1, and 3:4 slide presets, live splitting, and ZIP export.
- [Pageonaut Instagram grid maker](https://www.pageonaut.com/tools/instagram-grid-maker) demonstrates 3:4 profile-grid tiles, multi-row layouts, and ordered downloads.
- [Photta Instagram carousel guide](https://www.photta.app/blog/how-to-make-an-instagram-carousel) summarizes Instagram image ratios and carousel slide limits.

## Run locally

```sh
npm install
npm run dev
```

## Check and build

```sh
npm test
npm run build
```

GitHub Actions and Jenkins pipelines run the test suite and production build on Node.js 22. The sample image and its generated crops are stored outside this Git project in `../local-assets/`.

## Deploy to Vercel

Push this project to a Git provider and import the repository in Vercel, or deploy from this folder with the Vercel CLI. `vercel.json` sets the Vite framework, production build command (`npm run build`), and output directory (`dist`). `.vercelignore` keeps local build and environment files out of deployment uploads.
