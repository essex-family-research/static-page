// Preview Worker: serves static assets with noindex. Large text assets
// (HTML/CSS/JS/JSON/SVG) are stored gzipped (`<path>.gz`) so deploy
// uploads stay within API argument limits; this worker expands them.
const TYPES = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8',
  xml: 'application/xml; charset=utf-8',
  svg: 'image/svg+xml',
  txt: 'text/plain; charset=utf-8',
}

function gzCandidates(pathname) {
  if (pathname.endsWith('/')) return [`${pathname}index.html.gz`]
  const last = pathname.split('/').pop()
  if (!last.includes('.')) return [`${pathname}/index.html.gz`, `${pathname}.html.gz`]
  return [`${pathname}.gz`]
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    for (const candidate of gzCandidates(url.pathname)) {
      const gz = await env.ASSETS.fetch(new URL(candidate, url))
      if (gz.ok && gz.body) {
        const ext = candidate.replace(/\.gz$/, '').split('.').pop()
        const body = gz.body.pipeThrough(new DecompressionStream('gzip'))
        return new Response(body, {
          headers: {
            'content-type': TYPES[ext] ?? 'application/octet-stream',
            'X-Robots-Tag': 'noindex, nofollow',
            'cache-control': 'public, max-age=0, must-revalidate',
          },
        })
      }
    }
    const res = await env.ASSETS.fetch(request)
    const headers = new Headers(res.headers)
    headers.set('X-Robots-Tag', 'noindex, nofollow')
    return new Response(res.body, { status: res.status, headers })
  },
}
