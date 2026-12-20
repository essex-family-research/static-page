// Lighthouse against the local preview build; asserts Perf >= 90, A11y >= 95.
// SEO is reported only: preview is intentionally noindex until cutover.
import { spawn } from 'node:child_process'
import lighthouse from 'lighthouse'
import * as chromeLauncher from 'chrome-launcher'
import { chromium } from '@playwright/test'

const PORT = 4322
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
  '--directory', '.cloudflare/output/v1/workers/default/assets'], { stdio: 'ignore' })
await new Promise((r) => setTimeout(r, 1200))
try {
  const chrome = await chromeLauncher.launch({ chromePath: chromium.executablePath(), chromeFlags: ['--headless=new', '--no-sandbox'] })
  try {
    const result = await lighthouse(`http://127.0.0.1:${PORT}/`, {
      port: chrome.port, output: 'json', logLevel: 'error',
      onlyCategories: ['performance', 'accessibility', 'seo', 'best-practices'],
      formFactor: 'mobile',
      screenEmulation: { mobile: true, width: 412, height: 915, deviceScaleFactor: 2.625, disabled: false },
    })
    const cats = result.lhr.categories
    const scores = Object.fromEntries(Object.entries(cats).map(([k, v]) => [k, Math.round(v.score * 100)]))
    console.log('Lighthouse scores:', JSON.stringify(scores))
    for (const id of ['largest-contentful-paint','total-blocking-time','cumulative-layout-shift','speed-index','uses-text-compression','uses-long-cache-ttl','render-blocking-resources','unused-css-rules','uses-responsive-images','offscreen-images']) {
      const a = result.lhr.audits[id]; if (a) console.log(id, a.score, a.displayValue || '')
    }
    for (const [k,v] of Object.entries(cats)) {
      const bad = v.auditRefs.filter(r=>r.weight>0).map(r=>result.lhr.audits[r.id]).filter(a=>a.score!==null&&a.score<1)
      if (bad.length) console.log(k,'failing:',bad.map(a=>a.id).join(', '))
    }
    const failures = []
    if (scores.performance < 90) failures.push(`performance ${scores.performance} < 90`)
    if (scores.accessibility < 95) failures.push(`accessibility ${scores.accessibility} < 95`)
    if (failures.length) { console.error('Lighthouse threshold failures:', failures.join('; ')); process.exit(1) }
    console.log('Lighthouse thresholds met (Perf>=90, A11y>=95). SEO capped by preview noindex until cutover.')
  } finally { await chrome.kill() }
} finally { server.kill() }
