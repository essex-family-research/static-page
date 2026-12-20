// @ts-check
import { defineConfig } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  site: 'https://essexfr.org',
  output: 'static',
  adapter: cloudflare(),
  vite: { plugins: [tailwindcss()] },
})
