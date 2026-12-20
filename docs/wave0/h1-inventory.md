# H1 — Homepage inventory & baseline (Wave 0, 2026-12-19)

Verified read-only in `genealogy-website-v1.0` on the Mac mini (branch `ci/staging-triggers`, clean tree).

## Current homepage serving
- Catch-all route `src/app/(frontend)/[[...slug]]/page.tsx`; slug `home` from Payload Pages, fallback `src/endpoints/seed/home-static.ts` (title "Home", hero heading block, "Wood of Essex" meta title).
- Production domain: essexfr.org (staging: staging.essexfr.org behind Cloudflare Access).

## Menubar / footer link targets (absolute production URLs on preview)
| Label | Path |
|---|---|
| Home (logo) | `/` |
| Map library | `/maps` |
| Wills index | `/wills` |
| Open mysteries | `/mysteries` |
| Community blog | `/blog` |
| About | `/about` |
| Contact | `/contact` |
| Account | `/account` |
| Manage content | `/admin` (not for public menubar) |
| Documents / Places | `/#archive` (homepage anchor — new homepage must keep or remap this anchor) |
| Learning Library | `/#learning` (homepage anchor — remap when Learning moves) |
| Family trees | `/#community` (homepage anchor) |
| Contribute a document | `/#join` (homepage anchor) |

Note: four current nav targets are homepage anchors. The Astro homepage must either preserve these anchor IDs or the cutover change must update the Hetzner menubar links. Recorded as a cutover checklist item.

## Search contract (verified)
- Route: `/search?q=<query>&page=<n>`; `q` parsed by `src/search/query.ts` (`parseSearchQuery`), results need query length ≥ 2.
- Astro hero search submits GET to `https://essexfr.org/search?q=...` (absolute production URL from preview).

## SEO baseline findings
- `public/robots.txt` and `public/sitemap.xml` in the repo still contain `example.com` placeholders (sitemap index lists pages/posts/maps/maps-images sitemaps). The live site presumably generates real values at build/deploy (`next-sitemap` postbuild). Flagged: verify live robots/sitemap before cutover; do not copy placeholder files into the Astro project.
- Preview must be triple-`noindex` + Cloudflare Access + canonical to `https://essexfr.org/`.

## Dynamic data sources
- ViewStats + `api/track-view`: daily click counts for Maps/Wills/community posts — source for 30-day most-viewed (UTC day boundaries).
- No existing source for Map/Will of the Week, most-discussed blog topic, or active members; API returns null/empty until Michael confirms definitions. No consent field exists for active members → empty.

## Learning redirect inventory (later change, recorded now)
15 old article URLs to 301-map at Learning cutover: 14 catalog articles under `/learning-library-of-nonconformity/`, `/learning-surnames/`, `/learning-research-strategies/` plus `/posts/acts-of-parliament`.
