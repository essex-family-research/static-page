# Proposal

## Why

The public Homepage is the entry point for roughly 2,000 visitors a day, but it is served by the Next.js/Payload application on Hetzner together with Maps, Wills, Blog, member accounts, and MongoDB. Michael approved (2026-12-19) a parallel, copy-first migration: build a new Homepage first in a separate Astro project on Cloudflare (Workers/Pages + R2 images), prove it on a `noindex` preview while the Hetzner homepage stays live, and only cut over routing after explicit approval. Learning and Mysteries follow in later changes; this change covers the Homepage only, plus the public data API it needs.

Design direction is already approved via the HTML mockup (`mockup_homepage.html`, 2026-12-19): Apple-style, burgundy accent taken from the unchanged `logo-wood.svg`, logo only in header/footer and never in the hero, a moderate rotating hero image frame, distinct per-character title entrance animations in black text, and visually separated sections.

## What Changes

- Create the new Astro + Tailwind CSS project (separate repository) with the Cloudflare adapter, design tokens ported from the existing design system, and a `noindex` preview deployment. No Hono in this phase; Astro server endpoints only.
- Build the Homepage to the approved mockup: slim menubar (logo, Maps, Wills, Learning, Mysteries, Blog, Search), hero "History, sharpened by research." with surname/parish/place search and rotating image frame (existing `public/` images served via R2, `prefers-reduced-motion` respected), "Where researchers are looking now." (most-viewed Maps/Wills, last 30 days), four tiles (Maps/Wills/Learning/Mysteries), Blog section, About with Map of the Week and Will of the Week, most popular blog topic (most discussed this week), most active member profiles this month (consented public information only), Call to Action, Contact, footer.
- Add a cached, public, read-only aggregate API on the Hetzner side (existing Next.js app) that feeds the dynamic homepage sections, built on the existing ViewStats/track-view data where it exists, with stale fallback so the homepage still renders when Hetzner is unavailable.
- Keep the Hetzner homepage live and unchanged throughout; no production routing, menubar, canonical, or sitemap change in this change. Cutover is a separate change (`cutover-home-learning-mysteries`) requiring Michael's explicit approval and a rollback plan.

## Capabilities

### New Capabilities

- `homepage-discovery`: The Astro Homepage experience — layout, sections, hero, search entry, motion, accessibility, preview indexing rules.
- `public-homepage-data-api`: The cached public aggregate data contract between Hetzner and the Astro homepage (most-viewed, weekly picks, popular topic, active members), including freshness, privacy, and fallback behavior.

### Modified Capabilities

None. Learning, Mysteries, RAG manifest sync, and cutover are separate later changes (`migrate-learning-mysteries-to-astro`, `preserve-rag-for-astro-content`, `cutover-home-learning-mysteries`).

## Impact

- New repository (Astro) and Cloudflare preview resources; R2 bucket/prefix for homepage images copied from existing `public/` assets with an asset manifest (key, alt, attribution, dimensions, hash).
- Existing repository: one new public read-only API route plus tests; no Payload schema, database, secret, workflow, or Dokploy changes. ViewStats collection and track-view behavior unchanged.
- No production deployment, merge to `main`/`staging`, or deletion of existing homepage code is authorized by this proposal. Implementation happens on feature branches with PR review; Michael approves merges and any production promotion.
- Open decisions that do not block drafting but must be settled before cutover: same-domain path routing vs long-term subdomain; exact definitions of "most discussed" and "active member"; data freshness TTL and preview stability period.
