# static-page

Static public pages for Essex Family Research (Homepage first, then Learning and Mysteries), built with Astro + Tailwind CSS and hosted on Cloudflare. Maps, Wills, Blog, Payload CMS, and MongoDB remain on Hetzner.

- OpenSpec change: `openspec/changes/add-astro-homepage/`
- Wave 0 artifacts (inventory, API contract, asset manifest): `docs/wave0/`
- Public images: R2 bucket `essex-media`, served via https://public-media.essexfr.org (`media/staging/astro-public/...` for preview, `media/prod/astro-public/...` for production).
- Preview is `noindex` and behind Cloudflare Access until cutover is explicitly approved.

Commands: `pnpm dev`, `pnpm build`, `pnpm preview`.
