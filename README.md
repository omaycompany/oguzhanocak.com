# Oğuzhan Ocak

An English website for commercial representation and business development in Türkiye. Plain HTML, CSS and JavaScript; no build dependencies or client-side framework.

## Run locally

```sh
npm run dev
```

Open http://127.0.0.1:4173/. Production files are in `dist/`.

```sh
npm run check
```

## Contact

The contact form prepares a message in the visitor's email application. It never claims an email was sent. The verified recipient is configured in `dist/site.js`. Do not use an unverified or invented mailbox. A recipient is still required before this flow is operational.

## Hosting

Production is hosted on GitHub Pages from `omaycompany/oguzhanocak.com`. The workflow in `.github/workflows/pages.yml` validates and deploys only `dist/` when website files change on `main`. There is no build step or dependency installation.

The canonical, social and sitemap origin is `https://oguzhanocak.com`. GitHub Pages must have that custom domain configured in repository settings. GoDaddy DNS points the apex to GitHub Pages and `www` to `omaycompany.github.io`.

The original private design preview is recorded in `.openai/hosting.json`; it is independent of the GitHub Pages production deployment.

## Visual direction

An overlapping O monogram and a photographic oval window express a local connection between markets. The palette combines cool pale blue, deep Bosphorus blue and white. Hanken Grotesk carries the typography, with Newsreader italic used for short accents. Numbering is reserved for the three sequential working stages.

## Assets

- Bosphorus photograph by Ahmed, [Unsplash](https://unsplash.com/photos/a-bridge-over-a-body-of-water-NtZ36LpYobc), used under the Unsplash licence. Source image: `photo-1659864154939-c2e292e7ae3c`.
- Hanken Grotesk and Newsreader: Google Fonts, SIL Open Font License; self-hosted Latin and Latin Extended WOFF2 subsets.
- Monogram and service icons are original SVG artwork created for this site.

No testimonials, client logos, performance figures, office address or professional biography beyond the supplied business model have been invented.
