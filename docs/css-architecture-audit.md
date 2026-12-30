# CSS architecture audit and refactoring plan

Date: 2026-12-30 (after Prettier formatting commit `efc22b2`)

Scope: `src/styles/global.css`, `src/styles/home.css`,
`src/styles/learning.css`, `src/styles/mysteries.css`, plus the embedded
`<style is:global>` block in `src/components/Menubar.astro`.

Method: PostCSS 8.5.35 AST analysis, `postcss-selector-parser` 7.2.1,
Stylelint 18.3.0 + `stylelint-config-standard` 41.1.0, and a dead-class scan
against `src/**/*.{astro,ts,mjs,js}` and the built HTML/JS (inline `<style>`
blocks excluded).

This phase is **audit and planning only**. No CSS architecture refactor is
done here.

## Baseline metrics

| File            |    Lines |   Rules | Declarations |        Classes | Stylelint baseline |
| --------------- | -------: | ------: | -----------: | -------------: | -----------------: |
| `global.css`    |     1073 |     164 |          547 |             62 |                 92 |
| `home.css`      |     1168 |     173 |          653 |             63 |                187 |
| `learning.css`  |     1104 |     208 |          604 |            100 |                 85 |
| `mysteries.css` |     1050 |     166 |          569 |             67 |                 88 |
| **Total**       | **4395** | **711** |     **2373** | **265 unique** |            **452** |

Existing Stylelint findings are tracked in `stylelint-suppressions.json`; see
`docs/stylelint-baseline.md` for the per-rule report.

## 1. Duplicate selectors

- 109 normalized selector keys appear in more than one rule block. Most are
  intentional base → media-query overrides: 115 of 147 rules inside media
  queries override a base selector.
- Only **6** are true same-context duplicates (Stylelint
  `no-duplicate-selectors`):
  - `global.css`: `:root` (line 4 and line 77, two token blocks).
  - `learning.css`: `sup.cite a` (3 blocks: lines 227, 707, 827),
    `.article-head` (140, 763), `.article-body` (189, 789),
    `.article-body p.lede` (197, 795).
- Cross-file selector collisions: `:root`, `*`, `html`, `.kicker`, `footer`,
  `.sr-only` (all other page rules are namespaced or scoped).

Recommendation: merge same-context duplicates only after checking why the
later block exists (several are the later "readability audit + design-system
pass", so the earlier declaration is dead). Track in
`deduplicate-css-selectors-and-overrides`.

## 2. Unnecessary overrides

- `home.css` duplicates `.sr-only` with the same declarations as `global.css`;
  `.kicker` repeats three `global.css` declarations and changes font-size;
  `html`/`*`/`html body` repeat or override global element rules (the file
  comment explicitly says the `html body` and `main …` bumps exist to "beat the
  shared global.css element rules whatever the stylesheet order ends up
  being").
- `learning.css` has two same-context `.article-head` blocks (padding changes
  from `var(--shell-top) 0 8px` to `var(--shell-top) 0 38px`), three
  `.article-body`-related overrides (font-size/line-height/color/lede size),
  three `sup.cite a { text-decoration: none }` blocks, and two
  `@media (max-width: 760px)` blocks that both set `.article-body` font-size
  (16.5px then 17.5px; the first is dead).
- `global.css` splits the token layer into two `:root` blocks and repeats
  `--shell-top`/`--shell-bottom` inside a mobile `:root` block.
- There are 7 `!important` declarations:
  - `global.css`: `.cta-btn` color; reduced-motion `*` animation/transition.
  - `home.css`: reduced-motion `*` scroll-behavior.
  - `learning.css`: `.gen-years` color; `.related-track` transform.
  - `mysteries.css`: `.mysteries-page *` transition (reduced motion).
- 44 `no-descending-specificity` findings (global 14, home 4, learning 23,
  mysteries 3) are cascade-order smells, not mechanical fixes.

Recommendation: remove duplicate/overridden blocks and `!important` case by
case with visual QA. Track in `deduplicate-css-selectors-and-overrides` and
`audit-css-specificity-order`.

## 3. CSS specificity conflicts

- 44 `no-descending-specificity` findings; examples in `global.css`:
  `.tile a` after `.links a:hover`, `.card p` after `.tile.dark p`,
  `footer a` after `.links a`; in `home.css`: `.pillar:hover` after
  `.pillar-grid > li:first-child .pillar`.
- The cascade is currently managed by selector strength and load order:
  `home.css` uses `html body` and `main …` prefixes to beat global element
  rules; `mysteries.css` scopes almost everything under `.mysteries-page`
  (165 of 166 rules) and uses a media-query `footer` override.
- Page CSS load order: `global.css` (all pages), `home.css` (homepage only),
  `learning.css` (Learning index/articles **and** Mysteries), `mysteries.css`
  (Mysteries only). Because `learning.css` is loaded on Mysteries, its global
  `table`, `th`, `td` and `figcaption` rules reach that page.

Recommendation: do **not** reorder selectors mechanically. Audit each file's
cascade from the computed styles / visual diff, fix in small per-file changes,
and only then consider layers. Track in `audit-css-specificity-order` and
`remediate-global-selector-pollution`.

## 4. Global selector pollution

42 bare element / global selector entries were found. The main ones:

- `global.css` (every page): `:root`, `html`, `*`, `img`, `body`, `main`,
  `section`, `h1`, `h2`, `footer`, `footer a`, `figcaption a`, `.fig-source a`,
  `:focus-visible`, plus their mobile variants.
- `home.css` (homepage only, but broad): `html body`, `main img`, `main a`,
  `main h1/h2/h3/p/ul/ol/figure`, `main ul, main ol`, `main section`.
- `learning.css` (Learning **and** Mysteries): `table`, `th, td`,
  `thead th`, `tbody th`, `.article…` (article-only classes are fine), and
  shared `.fig`/`.lightbox` rules live in `global.css`.
- `mysteries.css`: `.mysteries-page` prefix is used consistently, except a
  `footer` media override.

Recommendation: scope element rules to their owning page/component where
possible, keep shared primitives in `global.css`, and move the table rules
from `learning.css` to an explicitly shared or `.article-body`-scoped block.
Track in `remediate-global-selector-pollution`.

## 5. Hardcoded design tokens

- 340 color literal occurrences, 157 unique values: `global.css` 82,
  `home.css` 119, `learning.css` 61, `mysteries.css` 78.
- Most frequent: `#fff` (48), `#1d1d1f` (12 = `--ink`), `#f5f5f7` (11 =
  `--tile`), `#8b071c` (9 = `--red`), `#991a2f` (9, no token), `#424245` (7, no
  token), `#c7c7cc` (7, no token), `#fbfbfd` (6 = `--bg`),
  `rgba(29, 29, 31, 0.08)` (6 = `--divider`), `#636366` (6), `#6e6e73` (5),
  `#4f4548` (5), `rgba(255, 255, 255, 0.35)` (5), `#000` (4 = `--title`),
  `#fdf6f2` (4 = `--cream`).
- 50 occurrences exactly match a global token value and could use `var(...)`.
- Multiple near-burgundy values (`#8b071c`, `#991a2f`, `#9d1628`, `#a30a22`,
  `#a81735`) bypass the single `--red` accent rule.
- `home.css` redefines global tokens with different values: `--ink`
  `#1d1d1f` → `#1b1215`, `--gray` `#5f5f64` → `#4f4548`, `--bg` `#fbfbfd` →
  `#f8f5f2`, `--tile` `#f5f5f7` → `#efe9e3`, `--cream` `#fdf6f2` → `#f5e9e0`;
  it also duplicates `--pad-section` vs global `--section-pad`, `--radius` /
  `--radius-lg` vs `--radius-card` / `--radius-fig`, `--shadow` /
  `--shadow-hover` vs `--shadow-card`. Meanwhile `html body` in `home.css`
  hardcodes `#fbfbfd` / `#1d1d1f` (the global values) instead of its own tokens.
- Raw `border-radius` values: `999px` (15), `16px` (10), `50%` (8), `18px` (6 =
  `--radius-card`), `20px` (5), `10px` (5 = `--radius-fig`).
- 12 custom properties are defined but never used in CSS or source:
  `--cream`, `--dark`, `--dark-2`, `--ink-soft`, `--muted`, `--on-dark`,
  `--pad-section`, `--radius-card`, `--radius-fig`, `--radius-lg`,
  `--shadow-card`, `--shadow-hover`.
- `--pop-dx` is used by CSS but defined at runtime in
  `src/pages/mysteries/index.astro` via `style.setProperty` — not a bug;
  document it as a runtime-set property.

Recommendation: first decide the canonical palette/token layer (global vs
homepage theme), then replace literals with tokens and remove unused tokens
in `consolidate-design-tokens`. High visual risk: verify each file with
Playwright before/after.

## 6. Component style isolation

- `Menubar.astro` embeds an 80-line `<style is:global>` block (38 rules). Its
  selectors are consistently scoped under `.site-header` / `body.logged
.site-header` (including `body:not(.logged) .site-header .brand span`), so it
  does not leak into page components. It is **not** in `src/styles/` and is
  not covered by `pnpm format:check` / `pnpm lint:css`; it is still written in
  the old compact style.
- Shared primitives (`.fig`, `.fig-*`, `.lightbox`, `.breadcrumb`,
  `.source-note`, `.sr-only`) live in `global.css`; `.kicker` and `.sr-only`
  are also redefined in `home.css`.
- `home.css` relies on being loaded only on the homepage to keep its
  `main …` and `html body` rules from leaking; `learning.css` is loaded on
  Mysteries too, so its element rules are not isolated from that page.
- `.tile`, `.tiles`, `.stat`, `.split-*`, `.case-*`, `.wide-*` etc. appear to
  be remnants of older page layouts (see dead CSS below).

Recommendation: extract or at least format/lint the Menubar style block in
`format-astro-and-menubar-styles`; keep shared component styles in
`global.css`, and scope page-owned styles with the page class (as
`mysteries.css` already does).

## 7. Responsive consistency

- 39 `@media` blocks total; breakpoints are fragmented:

| Breakpoint/feature                           | Blocks |
| -------------------------------------------- | -----: |
| `max-width: 760px` (canonical mobile)        |     14 |
| `max-width: 1100px`                          |      3 |
| `max-width: 900px`                           |      3 |
| `max-width: 640px`                           |      3 |
| `max-width: 720px`                           |      2 |
| `max-width: 480px`                           |      1 |
| `max-width: 560px`                           |      1 |
| `max-width: 820px`                           |      1 |
| `max-width: 1024px`                          |      1 |
| `min-width: 640px`                           |      1 |
| `(min-width: 761px) and (max-width: 1100px)` |      1 |
| `prefers-reduced-motion: reduce`             |      8 |

- Media blocks are not ordered monotonically in the files (e.g.
  `global.css` has `max-width: 760px` at line 421 before `max-width: 1100px`
  at 426; `home.css` has 900 → 760 → 1024 → 760; `mysteries.css` has
  760 → 900 → 640 → 760 → 820 → 720 → 900 → 560 → 640). Non-monotonic order
  makes overrides hard to reason about.

Recommendation: keep `760px` as the canonical mobile breakpoint and define
named desktop/tablet breakpoints (e.g. 1100px, 900px, 640px) in one documented
place; move each file's media blocks into ascending order. Track in
`unify-responsive-breakpoints`.

## 8. Dead CSS

- Heuristic scan found **26 class names** with no use in `src` templates/JS or
  built HTML/JS (inline styles stripped):
  `body-copy`, `body-sub`, `breadcrumb-bar`, `case-body`, `case-list`,
  `case-wide`, `chip-list`, `cta-btn`, `dark-cta`, `district-grid`,
  `fig-title`, `gen-card`, `gen-cards`, `gen-years`, `hero-with-breadcrumb`,
  `lbb-quote`, `quote-band`, `split-fig`, `split-section`, `stat`, `stat-grid`,
  `stat-line`, `tile`, `tiles`, `wide-fig`, `wide-pair`.
  Note: `wide-fig`/`split-fig` are mentioned in `openspec/design-system.md`,
  `wide-pair` in a test comment and `tile`/`tiles` in OpenSpec docs — verify
  those references before deleting.
- One keyframes definition is unused: `@keyframes chIn` in `global.css:501`
  (no animation reference in CSS or JS). The other 7 global keyframes and 3
  homepage keyframes are referenced.
- 12 unused custom properties (section 5). `--pop-dx` is runtime-set by
  `src/pages/mysteries/index.astro`.
- The `wide-fig` / `split-fig` Mysteries rules are likely legacy from the
  v43 mockup evolution.

Recommendation: remove in `remove-dead-css` only after grepping tests/OpenSpec
and a visual check; do not remove runtime-set `--pop-dx`.

## 9. CSS Cascade Layers applicability

- None of the four source stylesheets uses `@layer`. Tailwind v4's built output
  defines `@layer theme, base, components, properties, utilities`; unlayered
  custom CSS currently wins over all Tailwind layers, which is why the source
  relies on `!important`, `html body`, and `main …` prefixes to control order.
- Layers would make ordering explicit and eliminate most specificity workarounds
  if adopted after the token/global/dead-CSS cleanup. Proposal (last, highest
  risk): declare `@layer theme, base, components, pages, utilities;` alongside
  Tailwind's import, move tokens/base rules into `base`, shared components into
  `components`, page CSS into `pages`, and keep true utilities last. Remember
  that `!important` reverses layer precedence (move/remove `!important` first)
  and that Tailwind's import introduces its own layers.
- Do **not** combine layers with formatting or the other refactors.

## Proposed OpenSpec changes (small, independently testable)

|   # | Proposed change                            | Scope / files                                                                                                                                           | Depends on | Acceptance                                                              |
| --: | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | ----------------------------------------------------------------------- |
|   1 | `format-astro-and-menubar-styles`          | Format/lint `Menubar.astro` `<style is:global>` (or extract to `src/styles/menubar.css`); widen `format:check`/`lint:css` to Astro style blocks if safe | —          | Zero pixel diff on every page; menubar e2e passes; format/lint passes   |
|   2 | `modernize-css-color-syntax`               | `alpha-value-notation`, `color-function-alias-notation`, `color-function-notation`, `color-hex-length` (116 colour declarations across 4 files)         | —          | Zero pixel diff; Stylelint suppressions drop by ~350; visual QA         |
|   3 | `modernize-css-media-queries`              | `media-feature-range-notation` (32 declarations)                                                                                                        | —          | Zero pixel diff at desktop/tablet/mobile; browser baseline verified     |
|   4 | `unify-responsive-breakpoints`             | Consolidate 480/560/640/720/820/900/1024/1100 into documented breakpoints; sort media blocks                                                            | 3          | Visual QA all pages/viewports; documented breakpoint list               |
|   5 | `consolidate-design-tokens`                | Resolve global vs homepage `:root` divergence; replace hardcoded colours/radii/shadows; remove/define unused tokens; document `--pop-dx`                | 2          | Visual QA all pages; token documentation updated; no unused tokens      |
|   6 | `deduplicate-css-selectors-and-overrides`  | Same-context duplicate blocks, `.sr-only`/`.kicker`, `:root` splits, `.article-*` overrides, `!important` review                                        | 5          | Visual QA; Stylelint `no-duplicate-selectors` = 0; no dead overrides    |
|   7 | `remediate-global-selector-pollution`      | Scope `table`/`th`/`td`/`figcaption` in `learning.css` (affects Mysteries), review `global.css` bare elements and `home.css` `main …`/`html body` rules | 4, 5       | Mysteries/Learning/Home visual QA; no unintended cross-page change      |
|   8 | `audit-css-specificity-order`              | Fix 44 `no-descending-specificity` findings per file after cascade review (never mechanical reorder)                                                    | 6, 7       | Per-file visual QA; Stylelint finding count = 0 or documented exception |
|   9 | `remove-dead-css`                          | 26 unused classes, `@keyframes chIn`, unused custom properties (keep runtime `--pop-dx`)                                                                | 5          | Grep/tests/visual QA; no dead selectors reported by coverage scan       |
|  10 | `fix-legacy-css-deprecations-and-prefixes` | `clip`, `word-break: break-word`, `:before`, flex-flow shorthand, vendor-prefix exception, `keyframes-name-pattern` renames                             | 2, 3       | Visual QA; documented exception for `-webkit-text-size-adjust` if kept  |
|  11 | `adopt-css-cascade-layers`                 | Declare layer order with Tailwind; migrate tokens/base/components/pages/utilities; remove specificity hacks                                             | 4–10       | Full visual QA; documented layer order; no `!important` for layering    |

Suggested order: 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11. Each change
must keep `pnpm format:check`, `pnpm lint:css`, `pnpm typecheck`, `pnpm test`,
`pnpm build` and Playwright desktop/tablet/mobile visual checks green, and must
update `stylelint-suppressions.json` only by removing fixed findings.
