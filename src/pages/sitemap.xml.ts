import type { APIRoute } from 'astro'
import { articles, canonicalUrl } from '../data/learning'

// Canonical production URLs. Preview stays noindex (meta + X-Robots-Tag +
// robots.txt) until cutover; this sitemap is ready for that day.
export const GET: APIRoute = () => {
  const urls = [
    'https://essexfr.org/',
    'https://essexfr.org/learning/',
    ...articles.map((a) => canonicalUrl(a.slug)),
    'https://essexfr.org/mysteries/',
  ]
  const body = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${u}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n')
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } })
}
