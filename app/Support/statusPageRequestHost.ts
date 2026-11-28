import { scopedRequestSnapshot } from '@stacksjs/config'

export function statusPageRequestHost(fallback: unknown): string {
  // The Stacks scope carries the Request that stx published for this render.
  const snapshot = scopedRequestSnapshot() as { request?: Request } | undefined
  const forwardedHost = snapshot?.request?.headers.get('x-forwarded-host')?.split(',')[0]?.trim()
  const hostname = forwardedHost || (typeof fallback === 'string' ? fallback : '')
  return hostname.replace(/:\d+$/, '').replace(/\.$/, '').toLowerCase()
}
