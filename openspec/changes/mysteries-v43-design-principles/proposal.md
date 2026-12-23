# Proposal

## Why

The Astro site (Homepage, Learning, Mysteries) has grown through approved mockups, and each mockup round re-derived the same rules by hand: section padding rhythm, typography scale, popover placement, chart restraint, content verbatim-ness. The Mysteries redesign (mockup v43, Michael approved 2026-12-23) consolidated those rules into one coherent design language. Without a written spec, the next page or fix will drift from it — or worse, copy another page's structure instead of building around its own content. This change records the design principles that the homepage and the Mysteries page now follow, so future changes (Learning refresh, cutover) inherit them deliberately.

## What Changes

- Add a `design-principles` capability specification under `openspec/specs/` via this change: page rhythm (section padding, hero/breadcrumb position, page gutters, `.wrap`), the type/colour system, section-background rules (flat, borderless, colour-boundary only), image-popover and term/place-popover rules, whole-card clickability and CTA economy, minimal charting, the ON THIS PAGE/IN THIS ARTICLE table-of-contents pattern, content provenance rules (design principles, not structure-copying; verbatim content; never inferred names or credits), the CUA Driver visual-verification rule, and mockup-production lessons.
- No production code changes beyond what the approved Mysteries v43 implementation already carries in this branch; this change is the normative design record those rules are checked against.

## Capabilities

### New Capabilities

- `design-principles`: The shared visual/UX/verification rules for the Astro site pages (homepage + Mysteries first), including rhythm, typography, backgrounds, popovers, cards, charts, TOC, content provenance, CUA verification, and mockup-production lessons.

### Modified Capabilities

None. `homepage-discovery` and `public-homepage-data-api` (change `add-astro-homepage`) remain authoritative for the homepage's own behaviour; where this spec states a rule the homepage already satisfies (rhythm, type scale), it generalises it rather than replacing it.

## Impact

- Docs only (OpenSpec). Reviewers use these requirements when reviewing page work: GLM Code QA checks content provenance and diff scope against them; GLM Visual QA checks layout/popover/chart rules against them.
- No header/footer/menubar behaviour, routing, data API, or production changes.
- Open decisions: none blocking. The design-principles spec is descriptive of approved practice (mockup v43 and the approved homepage), not a redesign.
