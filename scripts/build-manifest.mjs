// Copies the built content manifest into docs/ as the committed snapshot and
// validates its shape. Run after `astro build` (wired into pnpm build).
import { copyFileSync, existsSync, readFileSync } from 'node:fs'

const built = '.cloudflare/output/v1/workers/default/assets/content-manifest.json'
if (!existsSync(built)) {
  console.error(`missing ${built} — run astro build first`)
  process.exit(1)
}
const manifest = JSON.parse(readFileSync(built, 'utf8'))
const problems = []
if (manifest.schemaVersion !== 1) problems.push('schemaVersion !== 1')
if (manifest.sourceProject !== 'static-page') problems.push('sourceProject !== static-page')
if (!Array.isArray(manifest.items) || manifest.items.length !== 23)
  problems.push(`expected 23 items, got ${manifest.items?.length}`)
for (const item of manifest.items ?? []) {
  for (const key of ['sourceId', 'canonicalUrl', 'title', 'excerpt', 'plainText', 'contentHash', 'status'])
    if (!item[key]) problems.push(`${item.sourceId}: empty ${key}`)
  if (!/^[0-9a-f]{64}$/.test(item.contentHash ?? '')) problems.push(`${item.sourceId}: bad contentHash`)
}
if (problems.length) {
  console.error('manifest validation failed:\n' + problems.join('\n'))
  process.exit(1)
}
copyFileSync(built, 'docs/content-manifest.json')
console.log(`content manifest ok: ${manifest.items.length} items -> docs/content-manifest.json`)
