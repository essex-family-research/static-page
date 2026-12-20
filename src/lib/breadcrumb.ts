export interface BreadcrumbItem { label: string; href?: string }
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
/** True when the eyebrow repeats a word already in the breadcrumb trail
 *  (Michael 2026-12-20: then the Article Eyebrow is dropped, no duplication). */
export function eyebrowDuplicatesBreadcrumb(items: BreadcrumbItem[], eyebrow?: string): boolean {
  if (!eyebrow?.trim()) return false
  const eye = norm(eyebrow)
  const eyeTokens = new Set(eye.split(' '))
  return items.some((i) => {
    const label = norm(i.label)
    if (!label) return false
    if (eye === label || eye.includes(label)) return true
    return label.split(' ').some((t) => t.length > 2 && eyeTokens.has(t))
  })
}
export function shouldShowEyebrow(items: BreadcrumbItem[], eyebrow?: string): boolean {
  return Boolean(eyebrow?.trim()) && !eyebrowDuplicatesBreadcrumb(items, eyebrow)
}
