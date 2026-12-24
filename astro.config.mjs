// @ts-check
import { defineConfig } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  site: 'https://essexfr.org',
  output: 'static',
  adapter: cloudflare(),
  // Inline all CSS into the HTML (no /_astro/*.css subresource). On
  // preview.essexfr.org behind Cloudflare Access, Brave Shields
  // (Aggressive) can stop the Access cookie reaching stylesheet
  // subresources, so Access answers with a 302 to its login page and
  // the page renders unstyled. Inlined styles arrive with the
  // already-authenticated document, so there is no stylesheet
  // request left to block or redirect.
  build: { inlineStylesheets: 'always' },
  vite: { plugins: [tailwindcss()] },
})
