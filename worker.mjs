export default {
  async fetch(request, env) {
    const res = await env.ASSETS.fetch(request)
    const headers = new Headers(res.headers)
    headers.set('X-Robots-Tag', 'noindex, nofollow')
    return new Response(res.body, { status: res.status, headers })
  },
}
