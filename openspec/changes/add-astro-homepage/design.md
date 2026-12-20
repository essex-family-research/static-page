# Design

## Context

Current state (verified read-only 2026-12-19 in `genealogy-website-v1.0`, branch `ci/staging-triggers`): the Homepage is served by the catch-all route `src/app/(frontend)/[[...slug]]/page.tsx` from Payload Pages with a `homeStatic` fallback. ViewStats (`src/collections/ViewStats.ts`) and `src/app/(frontend)/api/track-view/route.ts` already record daily click counts for Maps/Wills/community posts, but there is no cached public aggregate API, and no data source yet for Map/Will of the Week, most-discussed blog topic, or most active members. Images live in `public/` (including `logo-wood.svg`, `maps-card.jpg`, `library-card.jpg`, `mysteries-card.jpg`, `blog-card.jpg`); some media already routes to R2. The approved mockup is a single self-contained HTML file; it is a design reference, not production code.

Decisions already made by Michael (2026-12-19): Homepage first, then Learning/Mysteries; Astro is the source of truth for Learning and Mysteries later; no Payload for Learning/Mysteries after migration; no Hono in phases 1–3; copy-first parallel run with `noindex` preview; cutover and old-file deletion only with explicit approval.

## Goals / Non-Goals

Goals:
- Astro Homepage matching the approved mockup, fast on Cloudflare, images via R2, accessible (WCAG 2.2 AA, keyboard, reduced motion), preview `noindex`.
- Dynamic sections fed by a cached public aggregate API with stale fallback; homepage renders usefully even if Hetzner is down.
- Design tokens and motion language ported once, as the foundation Learning/Mysteries will reuse.

Non-Goals:
- Learning, Mysteries, Blog/EmDash, RAG manifest sync, production cutover, menubar/routing changes on the live site, member login on Cloudflare, Hono or any new API framework.

## Decisions

1. **Astro + Tailwind CSS + Cloudflare adapter; static-first.** Homepage is prerendered; only the dynamic aggregate sections hydrate/fetch at the edge or client with cache. Motion: CSS + View Transitions first, Motion One for JS interaction, React Motion only inside islands that truly need it. Alternative considered: Next.js copy — rejected, heavier than needed for a read-heavy public page and duplicates the Hetzner stack.
2. **Same-domain path routing at cutover (recommended), subdomain preview now.** Preview runs on its own subdomain with `noindex` (meta + `X-Robots-Tag` + robots), canonical pointing at the production homepage URL. At cutover (separate change), a Cloudflare Worker routes `/` to Astro while `/maps`, `/wills`, `/blog`, `/posts`, account, and Payload API stay on Hetzner, preserving URLs and SEO. Final routing choice is Michael's before cutover.
3. **Aggregate API on Hetzner, contract-first and framework-independent.** One public GET endpoint returns `schemaVersion`, `generatedAt`, `stale`, `mostViewedMaps`, `mostViewedWills`, `mapOfWeek`, `willOfWeek`, `popularBlogTopic`, `activeMembers`. Only already-public aggregate data; `activeMembers` is empty (section hidden) unless a member has explicit public-display consent. Edge cache with TTL + `stale-while-revalidate`; Astro keeps a last-good snapshot as fallback. Most-viewed uses ViewStats over a unified 30-day window for both Maps and Wills. Weekly picks, popular topic, and active members need new aggregation logic on Hetzner; definitions to be confirmed with Michael (recommended: valid comments in 7 days; consented public activity in 30 days).
4. **Images via R2 with an asset manifest.** Copy the approved `public/` images to R2 under stable keys; manifest records key, alt text, attribution, dimensions, and hash. The logo file is used byte-for-byte unchanged, header/footer only. Hero image list is configuration-driven so the set can change without code edits.
5. **Title motion per section, black text only.** Each large section title gets a distinct per-character entrance animation (mockup is the reference); animations replay on entering the viewport, never hide content if JS/motion is unavailable, and are disabled/static under `prefers-reduced-motion`. Sections are separated by alternating backgrounds or dividers.
6. **Search entry points at the existing search.** Hero search submits surname/parish/place to the current Hetzner search route; no new search backend in this change.

## Risks / Trade-offs

- Dynamic data definitions (weekly picks, popular topic, active members) are not settled → API returns those fields nullable/empty and sections hide gracefully until Michael confirms definitions; do not fabricate data.
- Hetzner outage → stale snapshot fallback with visible freshness handled in design; homepage must never hard-fail on API errors.
- Preview indexing or canonical mistakes → `noindex` at three layers plus a pre-cutover SEO checklist in the cutover change.
- Mockup-to-production drift → visual comparison against the mockup at desktop/mobile widths is an acceptance step, including logo integrity and hero frame size/pace.
- Token/motion duplication with the old repo → port tokens once into the Astro repo as the single source for the new frontend; old repo tokens remain authoritative for Hetzner pages until cutover.

## Migration Plan

Phase 0 contracts/baseline (URL inventory, API schema, asset manifest, Lighthouse/SEO baseline) → Astro foundation + Homepage preview → Hetzner aggregate API → preview hardening (accessibility, performance, fallback tests). Production cutover, redirects, and old-code removal are explicitly out of this change and gated on Michael's approval in `cutover-home-learning-mysteries`, with routing-level rollback to the Hetzner homepage.

## Open Questions

- Same-domain Worker path routing vs long-term subdomain (recommendation: path routing, subdomain preview).
- Definitions: "most discussed" window/metric; "active member" metric and consent source; who selects Map/Will of the Week (editorial pick vs computed).
- Freshness TTL for the aggregate API and required preview stability period before cutover.

## Independent review fixes (Kimi K3, 2026-12-19: PASS WITH FIXES)

- Staging validation: the aggregate endpoint may be deployed to **staging** with Michael's approval so H13 validates against a real API; production deployment remains out of scope. Local, staging, and production evidence stay separate.
- CORS: the aggregate endpoint allows only the preview origin (allowlist), `Access-Control-Allow-Credentials: false`, no cookies, no personalized/session data; rate limiting or cache-only serving protects the public endpoint.
- Snapshot ownership: Hetzner stores its last-good snapshot and serves it with `stale: true` when aggregation fails; the Astro layer keeps its own last-good snapshot for total Hetzner outages. Priority: fresh response > Hetzner stale > Astro snapshot > hidden dynamic sections. Maximum stale age to confirm with Michael (recommended 24h, then hide dynamic sections).
- Hero accessibility: visible, keyboard-focusable pause/play control with an accessible label (WCAG 2.2.2), in addition to hover/hidden-tab pause and reduced-motion static mode.
- 30-day window: UTC day boundaries matching ViewStats daily granularity; the partial current day is included as recorded so far; ranking tests cover boundary days.
- Consent blocker: no public-display consent field exists yet; `activeMembers` stays empty until a real consent source is built in a separate change. Consent is never inferred from activity.
- Preview links: menubar, tiles, and search use absolute production URLs (query string preserved) so nothing 404s on the preview domain.
- Performance thresholds (proposed, Michael to confirm before Wave 4): LCP ≤ 2.5s, CLS ≤ 0.1, INP ≤ 200ms on mid-tier mobile; Lighthouse Performance ≥ 90, Accessibility ≥ 95; homepage JS budget ≤ 100KB gzipped excluding images.
- Responsive images: R2 manifest includes size variants per key; markup uses `srcset`/`sizes`, AVIF/WebP with fallback, fixed `width`/`height` against CLS.
- Shared contract: versioned JSON Schema file copied into both repos with two-way contract tests; schema changes bump `schemaVersion`.
- Preview access control: Cloudflare Access (or equivalent auth) on the preview domain in addition to `noindex`; removed only in the cutover change.

## R2 storage (Michael, 2026-12-19)

Public-page images (Homepage, Learning articles, Mysteries, any public page) use the existing R2 bucket `essex-media`, served from `https://public-media.essexfr.org`. Staging: `MEDIA_STORAGE_ENV=staging`, `R2_MEDIA_PREFIX=media/staging/`; production: `MEDIA_STORAGE_ENV=prod`, `R2_MEDIA_PREFIX=media/prod/`. Astro assets live under an `astro-public/` sub-namespace (`media/staging/astro-public/<key>`, `media/prod/astro-public/<key>`) to avoid colliding with Payload AI-media keys (`media/<env>/<sha256>/...`) and imported-B2 keys (`<env>/imported-b2/...`) documented in the old repo's `docs/architecture/storage-and-media.md`. No new bucket is created. R2 credentials stay in server/CI secrets only. Member-only/private assets never use this public bucket.
