// Preview Worker: serves static assets with noindex, and expands the
// gzipped content manifest (kept gzipped in assets so deploy uploads
// stay within API argument limits).
export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    if (url.pathname === '/content-manifest.json') {
      const gz = await env.ASSETS.fetch(new URL('/content-manifest.json.gz', url))
      if (gz.ok) {
        const body = gz.body.pipeThrough(new DecompressionStream('gzip'))
        return new Response(body, {
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'X-Robots-Tag': 'noindex, nofollow',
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
