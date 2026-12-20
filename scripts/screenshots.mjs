// Visual QA screenshots: learning index, an article, mysteries at
// desktop/tablet/mobile. Usage: pnpm build && node scripts/screenshots.mjs
import { spawn } from 'node:child_process'
import { chromium } from '@playwright/test'
import { existsSync, readFileSync } from 'node:fs'

const PORT = 4323
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
  '--directory', '.cloudflare/output/v1/workers/default/assets'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 1200))
const viewports = {
  desktop: { width: 1440, height: 900 },
  tablet: { width: 820, height: 1180 },
  mobile: { width: 390, height: 844 },
}
const pages = {
  'learning-index': '/learning/',
  'learning-article': '/learning/catholic-history/',
  mysteries: '/mysteries/',
}
try {
  const browser = await chromium.launch()
  for (const [name, viewport] of Object.entries(viewports)) {
    const page = await browser.newPage({ viewport })
    // Visual QA before R2 upload finishes: serve learning images from the
    // local resized set when present (same bytes that go to R2).
    await page.route('**/media/staging/astro-public/learning/**', (route) => {
      const name = new URL(route.request().url()).pathname.split('/').pop()
      const file = `/tmp/learning-images/${name}`
      if (existsSync(file)) route.fulfill({ body: readFileSync(file), contentType: 'image/webp' })
      else route.continue()
    })
    for (const [slug, path] of Object.entries(pages)) {
      await page.goto(`http://127.0.0.1:${PORT}${path}`, { waitUntil: 'networkidle' }).catch(() => {})
      await page.waitForTimeout(3200)
      await page.screenshot({ path: `tests/screenshots/${slug}-${name}.png` })
      console.log(`${slug}-${name}.png`)
    }
    await page.close()
  }
  await browser.close()
} finally { server.kill() }
