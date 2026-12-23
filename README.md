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

The site uses `info@oguzhanocak.com` as the company enquiry address and includes a Cloudflare Worker backend in `worker/` powered by native **Cloudflare Email Service** (`[[send_email]]` binding `EMAIL`).

### 1. Onboard `oguzhanocak.com` to Cloudflare

1. Add `oguzhanocak.com` as a zone in the Cloudflare dashboard (Free plan).
2. Update the nameservers at GoDaddy to the two Cloudflare nameservers while keeping the four GitHub Pages apex `A` records (`185.199.108.153`–`111.153`) and the `www` `CNAME` (`omaycompany.github.io`).

### 2. Enable Cloudflare Email Sending and Email Routing

```sh
npx wrangler email sending enable oguzhanocak.com
npx wrangler email routing enable oguzhanocak.com
npx wrangler email routing addresses create <destination-inbox@example.com>
```

Verify the destination inbox email link, then route `info@oguzhanocak.com` to that verified destination address in Cloudflare Email Routing.

### 3. Deploy the Worker and connect it to the site

```sh
cd worker
npx wrangler deploy
```

- Set `contactEndpoint` in `dist/site.js` to `https://oguzhanocak-contact.omaycompany.workers.dev/api/contact`.
- Run Worker unit tests locally with `npm test` inside `worker/`.

While `contactEndpoint` is empty, the form automatically falls back to preparing a `mailto:info@oguzhanocak.com` draft in the visitor's email app instead of showing a disabled button.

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
