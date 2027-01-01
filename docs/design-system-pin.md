# Shared Design System pin (Phase 1)

This repository pins the Essex Family Research Shared Design System and
Engineering Standards v1.0.0 as generated artifacts. Phase 1 adds pins/checks
and documentation only; **no page markup, CSS or visual output is switched to
shared Menubar/Footer or editorial CSS** at pin time. Phase 2 (static-page
PR #14) now adopts the shared Menubar/Footer and canonical navigation;
editorial CSS adoption remains Phase 3+ with
owner-approved verification.

## Pinned release

- Canonical source: https://github.com/essex-family-research/essexfr-design-system
- Design System version: `1.0.0`
- Engineering Standards version: `1.0.0`
- Source reference: `1.0.0+tree.a84aca5f91bd8f964653c32af6755f2ac662044197bf04b805151ceb1e9b2e21`
- Manifest SHA-256: `0e0eedca6e288217ce1212f4b820b6b1fc3abb3bac959a206d0b54767b9776cd`
- Lock file: `design-system.lock.json`
- Generated artifacts: `src/generated/design-system/` (do not edit by hand)
- Local verifier: `scripts/check-design-system.mjs` (copied from canonical source)

## Commands

```bash
node scripts/check-design-system.mjs
# CI trusted verification against the official manifest:
node scripts/check-design-system.mjs \
  --official-manifest https://raw.githubusercontent.com/essex-family-research/essexfr-design-system/2d772dba86dac0b93a123f2c0e770260beea6d7c/dist/manifest.json
```

CI runs the official-manifest check before the existing format, lint,
typecheck, unit tests and production build. The URL uses the immutable
canonical Phase 1 commit until the owner merges and creates release tag
`v1.0.0`; switch to the tag URL as part of the release follow-up. The check is
CI-only and is not a runtime/build dependency.

## Updating and rollback

Updates happen only through a dedicated consumer PR from a human using
`npm run export:pin -- --consumer ../static-page` in the canonical repository.
Never hand-edit generated files or the lock. Rollback = revert the pin PR (or
restore the previous generated directory, check script and lock) and rerun the
check/build. See `docs/consumer-integration.md` in the canonical repository.

## Boundaries

- No Learning/Mysteries content, images, captions or sources changed.
- No authentication, session, database, DNS, routing, Worker deploy or
  production change.
- `maps.css` formatting debt and existing Stylelint suppressions remain
  separate; this pin adds no CSS source to the site.
