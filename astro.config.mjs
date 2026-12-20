// @ts-check
import { defineConfig } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  site: 'https://essexfr.org',
  output: 'static',
  adapter: cloudflare(),
  // Single small stylesheet: inlining removes a render-blocking request
  // on every page (Cloudflare compresses the HTML in production).
  vite: { plugins: [tailwindcss()] },
})
