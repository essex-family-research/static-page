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
  // Dev/preview parity with the Worker's same-origin media proxy: forward
  // /media/astro-public to R2 (public-media.essexfr.org) so local runs load
  // images the same same-origin way the preview does.
  vite: {
    plugins: [tailwindcss()],
    server: {
      proxy: {
        '/media/astro-public': { target: 'https://public-media.essexfr.org', changeOrigin: true },
      },
    },
    preview: {
      proxy: {
        '/media/astro-public': { target: 'https://public-media.essexfr.org', changeOrigin: true },
      },
    },
  },
})
