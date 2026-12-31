# CSS tooling and Stylelint baseline report

Date: 2026-12-30

Tooling: Prettier 3.10.3, `prettier-plugin-astro` 1.1.2, Stylelint 18.3.0,
`stylelint-config-standard` 41.1.0.

## Commands

- Format CSS: `pnpm format`
- Verify formatting: `pnpm format:check`
- Lint CSS: `pnpm lint:css`

Both `format:check` and `lint:css` run in CI (`.github/workflows/ci.yml`),
alongside the existing typecheck, unit tests and production build gates.

## Configuration decisions

`stylelint.config.mjs` extends `stylelint-config-standard`. All rules remain
enabled except:

1. `at-rule-no-unknown` ignores Tailwind CSS v4 directives (`tailwind`,
   `apply`, `theme`, `screen`, `variants`, `responsive`, `utility`,
   `custom-variant`, `source`, `config`) so Tailwind syntax is recognised.
2. `import-notation` is set to `string` because Tailwind CSS v4 uses
   `@import "tailwindcss";` (not `url()`).
3. Three purely stylistic blank-line rules are disabled because Prettier owns
   CSS whitespace formatting and does not insert blank lines before
   rules/at-rules/comments:
   - `rule-empty-line-before`
   - `at-rule-empty-line-before`
   - `comment-empty-line-before`

No other Stylelint rules were disabled. No rule was weakened just to make the
gate pass.

## Existing violations (baseline)

After Prettier formatting, Stylelint reports **452 existing findings** in the
four stylesheets:

| File                       | Findings |
| -------------------------- | -------: |
| `src/styles/global.css`    |       92 |
| `src/styles/home.css`      |      187 |
| `src/styles/learning.css`  |       85 |
| `src/styles/mysteries.css` |       88 |

These are recorded in `stylelint-suppressions.json` using Stylelint's
suppression baseline (`stylelint --suppress`). The normal `pnpm lint:css` run
passes for this exact baseline and **fails for any new finding** (verified with
a probe stylesheet containing a new `color-hex-length` violation: exit code 2).
The baseline is a ratchet for new work, not a way to disable rules.

| Rule                                                 | Count | Proposed handling (separate change)                                                                                                                                                                                            |
| ---------------------------------------------------- | ----: | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `alpha-value-notation`                               |   116 | Modernise colour alpha syntax (e.g. `0.12` -> `12%`). Auto-fixable; safe given the Tailwind v4 browser baseline; verify visually. Change: `modernize-css-color-notation`.                                                      |
| `color-function-alias-notation`                      |   116 | Together with the next two rules, convert `rgba(…)` to modern `rgb(… / …)`. Same change: `modernize-css-color-notation`. Do not fix in this PR.                                                                                |
| `color-function-notation`                            |   116 | Same as above; one colour declaration triggers all three rules (116 declarations).                                                                                                                                             |
| `no-descending-specificity`                          |    44 | Do **not** reorder mechanically: selector order is cascade behaviour. Requires per-file cascade review with before/after visual QA. Change: `audit-css-specificity-order` (split per stylesheet if needed).                    |
| `media-feature-range-notation`                       |    32 | Convert `max-width: 760px` to `width <= 760px` context notation. Auto-fixable and safe for the Tailwind v4 browser baseline; verify visually. Change: `modernize-css-media-queries`.                                           |
| `keyframes-name-pattern`                             |     9 | Rename camelCase `@keyframes` (e.g. `chIn`) to kebab-case and update `animation` references. Check for JS references first. Change: `normalize-animation-names`.                                                               |
| `no-duplicate-selectors`                             |     6 | Review duplicates (`:root` in `global.css`; `sup.cite a`, `.article-head` in `learning.css`). Some are intentional overrides; merge only after cascade review. Change: `deduplicate-css-selectors`.                            |
| `value-keyword-case`                                 |     5 | Mostly font-family proper names (`Georgia`, `Cambria`, `BlinkMacSystemFont`) in custom properties / values. Prefer configuring font-family handling or lowercasing safely after review. Change: `stylelint-font-keyword-case`. |
| `color-hex-length`                                   |     2 | `#0066cc` -> `#06c`, `#ffffff` -> `#fff`; visual-neutral. Fold into `modernize-css-color-notation`.                                                                                                                            |
| `property-no-deprecated`                             |     2 | Deprecated `clip` property in `global.css` and `home.css`; replacement can affect clipping/overflow behaviour. Change: `audit-css-deprecated-properties`.                                                                      |
| `declaration-block-no-redundant-longhand-properties` |     1 | `flex-direction` + `flex-wrap` -> `flex-flow` in `home.css`; verify shorthand reset semantics. Change: `deduplicate-css-selectors` (or a small `css-declaration-cleanup` change).                                              |
| `property-no-vendor-prefix`                          |     1 | `-webkit-text-size-adjust` in `home.css` is kept for Safari compatibility. Propose a documented exception in `stylelint.config.mjs` rather than removal. Change: `stylelint-legacy-prefix-exceptions`.                         |
| `declaration-property-value-keyword-no-deprecated`   |     1 | `word-break: break-word` in `learning.css`; replacement (`overflow-wrap`) can change wrapping. Change: `audit-css-deprecated-properties`.                                                                                      |
| `selector-pseudo-element-colon-notation`             |     1 | `:before` -> `::before` in `learning.css`; visual-neutral modern syntax. Change: `normalize-css-pseudo-elements`.                                                                                                              |

## Updating the baseline

Only when a dedicated follow-up change fixes violations:

1. Run `pnpm lint:css` and confirm the fixed findings are gone.
2. Regenerate the suppression file from the remaining findings:
   `rm stylelint-suppressions.json && pnpm exec stylelint "src/styles/**/*.css" --suppress --suppress-location .`
   (Stylelint prints an experimental-feature warning; the file records counts
   per file and rule.)
3. Update this report's counts in the same change.

Never add new violations to `stylelint-suppressions.json` to make CI pass.
Fix them or open a separate change. Do not auto-fix rules that can change
cascade, specificity, breakpoints or rendering without before/after Playwright
visual verification.
