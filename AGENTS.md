# AGENTS.md — coding standards for this repository

This file is the shared contract for every human and AI agent working on
`static-page`. Follow it together with `openspec/design-system.md`.

## Engineering Standards and Shared Design System pin

- Canonical Engineering Standards **v1.0.0** and Shared Design System
  **v1.0.0** are pinned in
  [`docs/design-system-pin.md`](docs/design-system-pin.md), with generated
  artifacts under `src/generated/design-system/`, `design-system.lock.json` and
  `scripts/check-design-system.mjs`.
- Run `pnpm design-system:check` before pushing. CI also verifies the pin
  against the official release manifest. Never edit generated artifacts or the
  lock by hand; update through the canonical `essexfr-design-system` export
  process in a separate PR.
- Phase 1 added the design-system pin/check. Phase 2 (static-page PR #14)
  adopts the shared Menubar/Footer and canonical navigation; editorial CSS
  remains Phase 3+ until owner-approved.

## Source code must be human-readable

- Write readable source: one CSS declaration per line, normal indentation and
  spacing, one rule per block. Never commit minified or one-line CSS/JS to make
  files smaller.
- **Production minification is done by the Vite/Astro build**, not by hand.
  Never format source for byte size.
- Prettier owns formatting; Stylelint owns CSS correctness and conventions.

## Tooling and configuration

| File                          | Purpose                                                                                  |
| ----------------------------- | ---------------------------------------------------------------------------------------- |
| `.prettierrc.json`            | 2 spaces, `printWidth: 100`, `singleQuote: true`, no semicolons, `prettier-plugin-astro` |
| `.prettierignore`             | Build output, lockfile, generated manifests and data JSON                                |
| `.editorconfig`               | UTF-8, LF, 2-space indent, final newline                                                 |
| `.zed/settings.json`          | Format on save; Prettier for CSS/SCSS/Less/Astro/JSON/Markdown/TS/JS/TSX/JSX             |
| `stylelint.config.mjs`        | `stylelint-config-standard` + Tailwind v4 compatibility                                  |
| `stylelint-suppressions.json` | Existing Stylelint debt baseline (see below)                                             |
| `docs/stylelint-baseline.md`  | Full Stylelint report and proposed follow-up changes                                     |

Zed details:

- `.zed/settings.json` enables `prettier.allowed` and sets
  `"formatter": "prettier"` for CSS (and other supported languages), so the CSS
  language server provides language features/lint but never formats CSS. The
  CSS formatter and CSS language server do not conflict.
- `format_on_save` is `on`. Saving a file through Zed formats it with Prettier
  using the project config.
- The Stylelint Zed extension can be installed from the Extensions store for
  in-editor linting; the CLI/CI gate is `pnpm lint:css`.

## Required commands

| Command             | What it checks                                 |
| ------------------- | ---------------------------------------------- |
| `pnpm format`       | Prettier write for CSS (`src/styles/**/*.css`) |
| `pnpm format:check` | Prettier check for CSS; runs in CI             |
| `pnpm lint:css`     | Stylelint for CSS; runs in CI                  |
| `pnpm typecheck`    | TypeScript (`tsc --noEmit`)                    |
| `pnpm test`         | Vitest unit tests                              |
| `pnpm test:e2e`     | Playwright end-to-end tests                    |
| `pnpm build`        | Production build                               |

The automated Prettier gate currently covers `src/styles/**/*.css` (the scope
of the CSS formatting rollout). The Prettier configuration applies project-wide;
other file types must be migrated in separate formatting-only changes before
widening the `format` / `format:check` globs.

## Non-negotiable rules for agents

1. **Never bypass or weaken a quality gate.** Do not add `|| true`,
   `continue-on-error`, `--no-verify`, skipped tests, or loosened assertions.
   Do not remove or weaken existing typecheck/unit/build steps in CI.
2. **Do not disable Stylelint rules to get a green run.** The only rules turned
   off are the three Prettier-conflicting blank-line rules documented in
   `stylelint.config.mjs`. All other rules stay on.
3. **Never add new violations to `stylelint-suppressions.json`.** The suppression
   file is a ratchet for existing debt only. New findings must be fixed, or
   covered by a separate OpenSpec change. Regenerate the baseline only after
   fixing findings:
   `rm stylelint-suppressions.json && pnpm exec stylelint "src/styles/**/*.css" --suppress --suppress-location .`
4. **Do not auto-fix findings that can change rendering** (cascade order,
   specificity, media-query range syntax, color syntax, deprecated properties,
   vendor prefixes, keyframes, pseudo-elements) without before/after Playwright
   visual verification at desktop, tablet and mobile. See
   `docs/stylelint-baseline.md` for the per-rule plan.
5. **Formatting-only changes are separate commits.** Prettier must not reorder
   selectors or declarations, and must not change cascade, specificity,
   responsive breakpoints or appearance. Preserve comments. Do not combine
   formatting with refactoring.
6. **Do not reorder CSS properties or selectors for style reasons** and do not
   add property-sorting plugins.
7. **CSS changes require visual verification** with Playwright at desktop
   (1440×900), tablet (820×1180) and mobile (390×844). Formatting-only changes
   must produce zero pixel diff.
8. **Tailwind/Astro compatibility:** keep Tailwind v4 at-rules/import syntax
   recognised by Stylelint, and use Prettier's Astro plugin for `.astro` files.
   Do not reformat `.astro`, `.ts`, `.mjs`, JSON data or Markdown in this
   formatting rollout without a separate formatting-only change and visual QA.
9. **Respect the design system:** shared tokens/components and page-specific
   style ownership are documented in `openspec/design-system.md`. Do not
   duplicate components or invent tokens.

## OpenSpec

- Visual/UX rules: `openspec/design-system.md` (see "Coding standards").
- Change proposals and plans: `openspec/changes/`.
- CSS architecture audit and proposed refactor changes: `docs/css-architecture-audit.md`.
- Follow OpenSpec changes for CSS refactors instead of mixing them with
  formatting or functional fixes.
