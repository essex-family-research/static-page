# Tasks

- [x] T1. Rewrite every user-facing Maps/Wills href in `src/` to `/maps/` and
  `/wills/` (menubar dropdowns incl. Parishes and How to read a will, footer
  nav + Explore column, homepage pillar CTAs and hero chips, homepage data
  fallbacks for most-viewed and Map/Will of the Week). Accept: grep shows no
  `essexfr.org/maps` or `essexfr.org/wills` anywhere in `src/`, comments
  included; no workers.dev Maps/Wills link.
- [x] T2. Leave canonical/OG/Twitter/site config, other essexfr.org links,
  learning content and all visual/design/layout untouched. Accept: diff
  touches only hrefs, comments, tests and this OpenSpec change; canonical/OG
  values byte-identical.
- [x] T3. Update existing unit/e2e expectations and add/extend link tests:
  nav/footer/CTA Maps=`/maps/`, Wills=`/wills/`, no workers.dev Maps/Wills
  link, canonical still `https://essexfr.org/...`. Accept: tests assert href
  values (not successful navigation — `/maps/`, `/wills/` 404 on the local
  static preview); no test weakened or deleted.
- [x] T4. Run gates: `pnpm typecheck`, `pnpm test`, `pnpm build`,
  `pnpm format:check`, `pnpm lint:css`, plus Playwright `tests/e2e/menubar.spec.ts`
  and `tests/e2e/homepage.spec.ts` (desktop + mobile). Accept: all pass.
- [ ] T5. Coordinator cutover: production essexfr.org serves `/maps/` and
  `/wills/` same-domain via the collections repo change; no routing/DNS/deploy
  step belongs to this repo. Accept: coordinator-led cutover, canonical/OG
  still unchanged.
