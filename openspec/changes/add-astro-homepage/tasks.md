# Tasks

Atomic tasks with dependencies, suitable model, and acceptance criteria. Muse coordinates; Codex (default model) architects/reviews design-level work; Kimi K3 reviews the plan and code independently; DeepSeek V4.1 Flash leads implementation; Gemma 4 31B / MiMo V2.6 Flash take small isolated tasks in separate worktrees. Nothing merges to `main`/`staging` and nothing deploys to production without Michael's explicit approval.

## Wave 0 — Contracts and baseline (no dependencies between H1–H3)

- [x] H1. Inventory current homepage URLs, inbound links, menubar targets, search route contract, and SEO baseline (canonical, sitemap, robots). Deps: none. Model: DeepSeek. Accept: inventory document reviewed; search submission URL verified against the live route shape.
- [x] H2. Freeze the aggregate API contract (`schemaVersion`, fields, nullability, error/stale semantics) as a typed schema shared by both repos. Deps: none. Model: Codex design, Kimi review. Accept: schema + example payloads (full, empty-sections, stale) validate.
- [x] H3. Asset manifest: list approved `public/` images for homepage/hero/tiles, copy plan to R2 (key, alt, attribution, dimensions, hash), logo byte-integrity check. Deps: none. Model: Gemma/MiMo. Accept: manifest complete; logo hash matches source.

## Wave 1 — Astro foundation (deps: H1, H3)

- [x] H4. (repo essex-family-research/static-page; Worker static-page-preview deployed to preview.essexfr.org behind Cloudflare Access app "EssexFR Static Preview", triple-noindex verified 2026-12-19) Create Astro + Tailwind project with Cloudflare adapter, preview deployment with triple `noindex`, canonical to production. Deps: H1. Model: DeepSeek. Accept: preview URL behind Cloudflare Access serves a placeholder page with noindex meta/header/robots verified by curl.
- [x] H5. Port design tokens (color, type, spacing) and base layout: menubar + footer with unchanged logo, section separation system. Deps: H3, H4. Model: DeepSeek. Accept: visual check vs mockup at desktop/mobile; logo only in header/footer.
- [x] H6. (16 objects uploaded to essex-media under media/staging/astro-public/ — WebP 480/960/1280 variants, brand, OG — public URLs verified 200; JPEG fallback variants pending Wave 2 image component) Upload homepage images to R2 per manifest; wire image component with alt, dimensions, lazy loading, error fallback. Deps: H3, H4. Model: MiMo. Accept: all manifest images load from R2; broken-image fallback verified.

## Wave 2 — Homepage sections (deps: Wave 1; H7–H10 parallelizable)

- [x] H7. Hero: headline, copy, links, search form to existing route, rotating image frame (config-driven list, fixed aspect, captions/indicators, reduced-motion static, pause on hover/hidden tab). Deps: H5, H6. Model: DeepSeek. Accept: mockup comparison; reduced-motion and no-JS checks pass; no layout shift.
- [x] H8. Static sections: four tiles, Blog section shell, About, Call to Action, Contact. Deps: H5, H6. Model: Gemma. Accept: links correct; section separation visible; responsive.
- [x] H9. Title motion system: distinct per-character entrance per large title, black text, replay on viewport entry, never hides content without JS, disabled under reduced motion. Deps: H5. Model: DeepSeek. Accept: each title visibly distinct; no-JS and reduced-motion render fully visible titles.
- [x] H10. Dynamic section components (most-viewed, Map/Will of the Week, popular topic, active members) against contract fixtures, including empty/hidden states. Deps: H2, H5. Model: DeepSeek. Accept: renders full, empty, and stale fixtures correctly.

## Wave 3 — Hetzner aggregate API (deps: H2; parallel with Wave 2)

- [~] H11. (implemented on genealogy-website-v1.0 branch feat/homepage-aggregate-api, PR #205 to staging, unit tests pass; awaiting Michael merge approval) Implement public aggregate endpoint in the existing Next.js app: 30-day most-viewed Maps/Wills from ViewStats, deterministic ranking, cache headers, last-good snapshot fallback with `stale` flag. Deps: H2. Model: DeepSeek. Accept: unit/integration tests for window, ranking, cache, and failure fallback; no non-public fields in payload.
- [ ] H12. Weekly picks / popular topic / active members: implement only after Michael confirms definitions; until then return null/empty with tests proving no fabricated data and consent-gated `activeMembers`. Deps: H2, Michael's definitions. Model: DeepSeek. Accept: definitions recorded in design.md; tests cover consent gating.
- [~] H13. (preview fetches staging aggregate API with schema guard + fixture snapshot fallback; live data activates after PR #205 merges and staging deploys) Connect Astro dynamic sections to the real endpoint with edge cache + snapshot fallback and schema-version guard. Deps: H10, H11. Model: DeepSeek. Accept: homepage renders with live data from the staging-deployed endpoint (Michael-approved staging deploy; production untouched); simulated API failure shows stale snapshot, not an error page.

## Wave 4 — Verification and handoff (deps: Waves 2–3)

- [ ] H14. Accessibility pass (WCAG 2.2 AA: semantics, keyboard, focus, labels, contrast, reduced motion) and Lighthouse/performance on production build; record local vs preview evidence separately. Deps: H7–H10, H13. Model: Kimi review + DeepSeek fixes. Accept: thresholds agreed with Michael are met or gaps listed with owners.
- [ ] H15. Visual acceptance vs approved mockup (desktop/mobile, hero pace/frame, title effects, section separation) with Michael. Deps: H14. Model: Muse coordination. Accept: Michael's explicit sign-off or a recorded change list.
- [ ] H16. Independent code review (Kimi K3), full local quality gates in both repos, PRs prepared for Michael's merge approval. Deps: H14. Accept: review evidence attached; no merge/deploy performed by agents.

## Dependency graph

H1,H2,H3 → H4 → H5,H6 → (H7,H8,H9,H10) ; H2 → H11,H12 → H13 (needs H10) → H14 → H15,H16.

## Out of scope reminders

Learning/Mysteries migration and redirects (15 article URLs including `acts-of-parliament`), RAG manifest sync, production cutover/routing, old-code deletion, Hono. Each is a separate change with its own approval.
