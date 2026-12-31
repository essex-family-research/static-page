# Proposal

## Why

Maps and Wills are served same-domain by the collections repo at
`https://essexfr.org/maps/` and `https://essexfr.org/wills/` (canonical
trailing slash), but this static site still links the old absolute
`https://essexfr.org/maps|wills` form in the nav, menubar dropdowns, footer,
homepage tiles/chips/CTAs and homepage data fallbacks. Cross-origin-style
absolute links bypass the coordinator's same-domain routing plan and would
break once that routing cutover happens; every user-facing Maps/Wills link
must be a same-domain relative href with the canonical trailing slash.

## What Changes

- Every user-facing Maps/Wills href in this repo becomes `/maps/` and
  `/wills/` respectively:
  - `src/components/Menubar.astro` — Collections dropdown: Maps, Wills,
    Parishes, How to read a will.
  - `src/layouts/Base.astro` — footer nav (Maps/Wills) and footer Explore
    column (Parish maps / Historic wills).
  - `src/pages/index.astro` — bento pillar CTAs (Maps/Wills) and hero chips
    (Parish maps / Historic wills).
  - `src/data/homepage.ts` — homepage data fallbacks: most-viewed Maps/Wills
    entries, Map of the Week, Will of the Week.
- No workers.dev link may serve Maps/Wills anywhere in nav/footer/CTA. The
  Community/auth workers.dev links are not Maps/Wills and stay unchanged.
- No canonical, Open Graph, Twitter or site-config change: essexfr.org
  canonicals stay exactly as-is. Other essexfr.org links (search, blog, about,
  contact, account), learning content, and visual/design/layout are untouched.
- Unit/e2e link tests updated and extended to assert nav/footer/CTA
  Maps=`/maps/` and Wills=`/wills/`, no workers.dev Maps/Wills link, and
  canonical still `https://essexfr.org/...`.

## Capabilities

### Modified Capabilities

None new. This is a link-href-only change within the existing homepage/menubar
capabilities; no behavior, markup structure, or styling changes.

## Impact

- References the collections-repo same-domain change that serves `/maps/` and
  `/wills/` on the essexfr.org origin. Locally, `/maps/` and `/wills/` 404 on
  the static preview (the collections worker serves them in production
  routing), so tests assert href values rather than navigating to them.
- **No routing, DNS, Cloudflare, workflow or deploy change in this repo.**
- **Canonical/OG unchanged; production essexfr.org untouched until the
  coordinator cutover.** This change only edits link hrefs in source and tests.
