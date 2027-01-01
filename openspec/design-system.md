# Unified design system — mandatory requirement

Michael, 2026-12-19. The approved Homepage is the reference standard.
Homepage, Learning, Mysteries and Blog MUST share one design system; no
off-system styles.

## Canonical Engineering Standards and Shared Design System pin (Phase 1)

- Canonical Engineering Standards **v1.0.0** and Shared Design System
  **v1.0.0** are pinned in `docs/design-system-pin.md` with generated artifacts
  under `src/generated/design-system/`, `design-system.lock.json` and
  `scripts/check-design-system.mjs`.
- Run `pnpm design-system:check`; CI also verifies the official release
  manifest. Never edit generated artifacts or the lock by hand.
- Phase 1 adds pins/checks only; Phase 2 (static-page PR #14) adopts the
  shared Menubar/Footer and canonical navigation; editorial CSS adoption
  remains Phase 3+.

## Principles (from the approved homepage)
- Apple-style: generous whitespace, quiet surfaces, content first.
- Solid-black titles with per-character entrance animation, a distinct
  animation variant per section.
- Burgundy (`--red: #8b071c`) is the sole accent colour. No other accent
  hues; neutrals come from the token set only.
- The original logo (seax + W on burgundy) is unchanged and appears only
  in header and footer — never in heroes.

## Tokens (src/styles/global.css `:root`)
- Colours: `--red`, `--red-bright` (term/citation markers), `--ink`,
  `--title` (solid black), `--gray`, `--bg`, `--tile`, `--cream`, `--blue`
  (inline links only).
- `--section-pad: clamp(64px, 9vw, 110px)` — equal spacing between every
  section on every page.
- `--radius-card: 18px`, `--radius-fig: 10px`, `--shadow-card`.
- `--serif` for article body and image overlay/popover titles.
- `--divider: 1px solid rgba(29,29,31,.08)`.

## Section rules
- Adjacent sections alternate background colours (white / `--tile` /
  `--cream`).
- A very thin divider line is used ONLY when two adjacent sections share
  the same background. Different backgrounds: no line.
- Section spacing is equal everywhere (`--section-pad`).

## Article rules (Learning/Blog)
- Text column 760–820px (65–75 characters per line), serif body.
- Every article has a hero image.
- Image component matches the old HistoricalImageBlockView (Michael
  corrected 2026-12-19): bottom-centred gradient overlay with the white
  serif title ONLY — the description and "Source: <name>" link belong to
  the white "Image details" popover (hover/focus/tap) and nowhere else;
  click opens lightbox.
- Blog article images MUST reuse this exact shared ArticleFigure component
  and behaviour (same overlay, popover, lightbox) — no separate blog image
  component.
- Context terms: body-colour text (never burgundy) with a fine burgundy
  dotted underline (~1.5px, offset 4px); hover/focus/tap shows the term
  popover card. FIRST-OCCURRENCE-ONLY: within one article each distinct
  term/entity is underlined and popover-enabled ONLY at its first
  occurrence — later repeats render as plain text (no link, no underline,
  no popover). Citation markers `[n]` are not terms and are never deduped.
- Term popover card (Michael's reference, 2026-12-19): white rounded card
  (~12–14px radius, soft shadow, min(30rem, viewport − 24px)); burgundy
  letterspaced uppercase kicker (taxonomy label, e.g. PLACE), serif bold
  title, short muted description, burgundy italic underlined "Read more →"
  as a REAL link to the term's href (external new-tab policy as the term
  link; citation popovers show no Read more); a small landscape thumbnail
  at the RIGHT of the text block when the data has an image; thin divider
  plus muted "Photo credit: <credit>" footer ONLY when the data has a
  credit — no thumbnail/credit means no thumbnail/footer shell.
- Blog must reuse this exact term component and FIRST-OCCURRENCE-ONLY rule
  (no separate blog term/popover implementation).
- References end-matter (Michael's reference screenshot — church-attendance,
  2026-12-19): quiet academic close in the article text column, left-aligned
  throughout — thin hairline, serif bold "References" (~30px desktop /
  ~26px mobile, solid black, NO entrance animation / AnimTitle), optional
  small muted `referenceNote`, then two optional groups each introduced by a
  burgundy letterspaced uppercase kicker (~12px semibold): "EDITORIAL
  VERIFICATION NOTES" (plain numbered `<ol>`, "1." style, ~15px, ~10px item
  gaps) and "INDEPENDENT SUPPORTING SOURCES" (entries numbered `[1]`..`[n]`
  in data order — burgundy underlined link `[n] <label>`, plain dark text
  when there is no URL, small muted description directly under each —
  ~18px entry gaps, NO cards, borders, dividers or circled numbers), thin
  hairline below the last entry. `citations[]` are popover/[n]-marker data
  ONLY and never render a second list: entry *i* carries
  `id="source-citation-<citations[i].id>"` (body `[n]` markers jump there;
  `:target` gets a subtle background) plus an inner `id="reference-<i+1>"`;
  entries without a citation take `id="reference-<i+1>"` themselves.
  Implemented in the shared `src/components/References.astro`.
- SPACING EXCEPTION — the one deviation from equal `--section-pad` section
  spacing (2026-12-19, the end-matter rhythm above is the requirement):
  body → hairline ~40–56px, hairline → "References" ~36–48px, last entry →
  hairline ~32–44px, hairline → next section kicker ~40–56px (≥ ~28px on
  mobile). The References section is always white regardless of band
  alternation and its hairlines may sit against a differing band background;
  the following section (Related) takes `.after-references` to cut its top
  padding and drop its own top divider. Do NOT "fix" this back to
  `--section-pad` stacking.
- Blog must reuse this exact References component and spacing (no separate
  blog end-matter implementation).
- Related articles: exactly 3 visible, auto-rotating slideshow through
  all related articles, pausing on hover (desktop) or touch (mobile);
  on mobile, horizontal rows with a small circular thumbnail before the
  title.

- Breadcrumb (Michael 2026-12-20): EVERY page (homepage, Learning index,
  article, Mysteries, future Blog index/post) keeps a LEFT-aligned
  breadcrumb in the homepage sans-serif, neutral gray (#6e6e73, current
  #424245), 13px quiet size that never competes with the title, subtle
  chevron "›" separators (never "/"), `nav aria-label="Breadcrumb"` +
  ol/li + aria-current="page", working links, wrap/truncate gracefully
  with no horizontal overflow at any width, and only a modest gap to the
  Article Header/title. If the breadcrumb already contains the Article
  Eyebrow word, the eyebrow is DROPPED (no duplication) — category info
  lives in the trail instead. Shared `src/components/Breadcrumb.astro` +
  `src/lib/breadcrumb.ts` dedupe helper; Blog must reuse both.
- Popover completeness (Michael 2026-12-20): every underlined term must
  resolve to a popover with category, title and a clear plain-language
  explanation (term entries keyed by link text in
  `src/data/learning/term-entries.json` override href-keyed previews when
  several terms share one destination); every article/blog image must
  render the title-only overlay + IMAGE DETAILS popover with title,
  description and Source. Missing information is researched from
  authoritative sources and filled in — never invented; unverifiable
  provenance keeps honest wording. Unit tests enforce both.

- Article body spacing (Michael 2026-12-20): paragraphs under different
  subtitles must not sit far apart — the compact References rhythm is the
  standard. Article sections do NOT stack `--section-pad` between subtitle
  blocks (that produced ~242px paragraph→subtitle gaps on desktop);
  target paragraph→paragraph ~16px, paragraph→subtitle ~48–56px,
  subtitle→paragraph ~14px, responsive at all widths, no double-margin
  stacking. Line-height inside paragraphs is unchanged. Blog reuses this.

- Magazine figure layout + lede (2026-12-30): Learning articles use the full
  1280/22 shell as a magazine spread. Figures stay in their original DOM and
  reading order (no block is relocated). Every in-body side figure sits
  directly before the paragraph run it illustrates, aligns its top edge with
  the paragraph's first line, and alternates sides (`fig-left`/`fig-right`):
  the paragraph run wraps around the figure on the opposite side, the float
  box extends to the last wrapped paragraph so every line keeps the
  side-column measure, and the gutter is sized so the wrapped text matches
  the prose measure (760px). A following heading always keeps at least 34px
  clearance from an overhanging figure. Paragraphs without a figure keep the
  reading measure (760px on the wide shell; 78% − 40px from 1000px up; full
  752px column below 1000px). Short paragraphs (<~2 wrapped lines), tall or
  narrow figures that cannot fit the paragraph run, and figures with no
  following paragraph become large centred plates on the page axis (landscape
  plates up to 620px wide; portrait/document plates height-capped at their
  natural aspect with a legible minimum width — 360px desktop / 290px tablet,
  and never below 26% of the container — so narrow tall documents such as the
  1724 Dagenham plan stay inspectable).
  Document-scale figures (>=900px source: newspaper scans, maps) are large
  centred feature plates (up to 760px; full-layout figures up to 960px).
  Tables, pie charts, card grids and figure pairs use a centred feature
  width on the wide shell (960px / 880px). Figure pairs sit side by side at a
  shared height with their natural aspect ratio (500px desktop / 380px
  tablet; two natural-aspect columns on mobile) instead of cover-cropping.
  Biography lists are an editorial two-column portrait grid from 1000px up;
  below 1000px they are single-column rows with the portrait beside the name
  and dates and the body text at full width below (portrait 112px, dates
  nowrap), uncropped on a neutral 4:5 mat, overlay titles wrapping in full,
  no card boxes. From 761px up side figures float beside their paragraph
  (tablet 38%/30% portrait, wide 32% rail); at <=760px all figures stack
  above their paragraph at 100% width with natural aspect. Portrait heroes
  are height-capped (560px desktop / 440px mobile). `h3.article-h3` subheads
  are bold black serif (24px max) for clear hierarchy. Lede paragraphs
  (`p.lede`) are serif italic in ink `#1d1d1f` (neutral — no extra accent
  colour) so readers recognise the opening summary at a glance. All figures
  still use the shared `ArticleFigure` (overlay, Image details popover,
  lightbox).

## Shared components (Michael: never two components that do the same function)
- One component per function; pages compose them and must not hand-roll the
  same markup. Current inventory and reuse:
  - `src/components/ArticleFigure.astro` — the image figure with title-only
    overlay, "Image details" popover and lightbox (rules above). Reused by
    Learning article heroes/bodies AND the Mysteries figure pairs; Blog
    article images reuse it unchanged. No per-section figure implementations.
  - `src/components/ArticleCard.astro` — the learning card. Reused by the
    Learning index grid (`variant="index"`, shows "N min read") and the
    Learning article related-cards slideshow (`variant="related"`, circular
    mobile thumbnail, no minutes); future Blog listings reuse it. The variant
    keeps its real behaviour difference: index picks `cardImage`, related
    picks `heroImageFor`, with matching `sizes`.
  - `src/components/SourceNote.astro` — the `fig-source` credit line (label
    is an external link when a URL is present, optional trailing note).
    Reused by the ArticleBlocks bio image, table and pie chart sources;
    future figure credits reuse it.
  - `src/components/ArticleToc.astro` — the floating article table of contents
    (fixed bottom-left round black button expanding into a black popover panel
    titled "IN THIS ARTICLE"); hover opens immediately and leaving closes after
    a 600ms grace delay, while the open-state button swaps to an X that closes
    it immediately. Replaces the old in-article "IN THIS ARTICLE"
    block on Learning articles; generated from the article's heading blocks
    (h2, plus h3 subheads when present), hidden when fewer than two headings.
    One-time auto-preview 3s after load (3s open then close, cancelled by any
    user interaction or significant early scroll; disabled under
    prefers-reduced-motion). Future Blog articles reuse it unchanged.
- Shared component styles live in `src/styles/global.css` (figure frame,
  overlay, popover, magazine float layouts, lightbox, source link) so every
  page composing them renders identically; page-level figure layouts
  (`.fig-pair`, `.table-fig`, `.pie-fig`, Mysteries `.wide-fig` / `.split-fig`)
  keep their page rules in `src/styles/learning.css`. Unit tests in
  `tests/unit/components.test.ts` enforce the consolidation.

## Coding standards (2026-12-30, mandatory for every human and AI agent)
- Source code MUST be human-readable: one CSS declaration per line, normal
  indentation and spacing. Production minification is done by Vite/Astro at
  build time — never commit minified or one-line CSS/JS.
- Prettier owns formatting (`.prettierrc.json`: 2 spaces, printWidth 100,
  singleQuote true, no semicolons, `prettier-plugin-astro`); Stylelint owns CSS
  correctness/conventions (`stylelint.config.mjs` extends
  `stylelint-config-standard`). Only the three Prettier-conflicting blank-line
  rules are disabled; never disable other Stylelint rules to pass.
- Zed uses Prettier for CSS and other supported languages via
  `.zed/settings.json` (format on save). CSS MUST use `"formatter": "prettier"`,
  never the CSS language server formatter.
- Formatting-only changes MUST be separate commits and MUST NOT reorder
  selectors/declarations or change cascade, specificity or breakpoints.
- `pnpm format`, `pnpm format:check` and `pnpm lint:css` are required; CI runs
  `format:check` and `lint:css` alongside typecheck, unit tests and build. Never
  bypass or weaken a quality gate.
- Existing Stylelint findings are tracked in `stylelint-suppressions.json`
  (report and per-rule plan in `docs/stylelint-baseline.md`). Never add new
  findings to that baseline; fix them or open a separate OpenSpec change. Do not
  auto-fix findings that can change rendering without before/after Playwright
  visual QA.
- `AGENTS.md` is the shared coding-standard contract for AI agents.

## QA gate
- Self-review rendered pages (desktop, tablet, mobile) for balance,
  proportion and readability like a professional designer before
  reporting; state honestly what was not visually verified.
- Playwright + unit + TypeScript + axe + Lighthouse (Perf ≥ 90,
  A11y ≥ 95) must pass; screenshots compared across pages for token,
  spacing, radius, shadow and title consistency.
