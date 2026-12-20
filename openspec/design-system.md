# Unified design system — mandatory requirement

Michael, 2026-12-19. The approved Homepage is the reference standard.
Homepage, Learning, Mysteries and Blog MUST share one design system; no
off-system styles.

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
- Citations & references: one left-aligned, numbered "Sources &
  references" section; numbers match the [n] markers; clicking a marker
  jumps to and highlights the entry.
- Related articles: exactly 3 visible, auto-rotating slideshow through
  all related articles, pausing on hover (desktop) or touch (mobile);
  on mobile, horizontal rows with a small circular thumbnail before the
  title.

## QA gate
- Self-review rendered pages (desktop, tablet, mobile) for balance,
  proportion and readability like a professional designer before
  reporting; state honestly what was not visually verified.
- Playwright + unit + TypeScript + axe + Lighthouse (Perf ≥ 90,
  A11y ≥ 95) must pass; screenshots compared across pages for token,
  spacing, radius, shadow and title consistency.
