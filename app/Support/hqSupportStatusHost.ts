import process from 'node:process'

export const hqSupportStatusHostname = 'status.hq.support'
export const hqSupportStatusPath = '/status/hq-support'

export function hqSupportStatusPageId(): number | undefined {
  const value = process.env.STATUSHQ_HQ_SUPPORT_PAGE_ID
  if (value === undefined || value === '') return undefined
  const id = Number(value)
  if (!/^[1-9][0-9]*$/.test(value) || !Number.isSafeInteger(id))
    throw new Error('STATUSHQ_HQ_SUPPORT_PAGE_ID must be a positive status page ID.')
  return id
}

function isHqSupportHost(requestHost: unknown): boolean {
  const hostname = typeof requestHost === 'string' ? requestHost.split(':')[0]?.toLowerCase() : undefined
  return hostname === hqSupportStatusHostname
}

export function publicStatusPageSelector(requestHost: unknown, slug: string) {
  if (!isHqSupportHost(requestHost)) return slug ? { column: 'slug', value: slug } as const : null
  const id = hqSupportStatusPageId()
  return id !== undefined && `/status/${slug}` === hqSupportStatusPath ? { column: 'id', value: id } as const : null
}

export function permitsHqSupportStatusPage(requestHost: unknown, page: { id?: unknown, custom_domain?: unknown, access_type?: unknown }): boolean {
  if (!isHqSupportHost(requestHost)) return true
  const pageId = hqSupportStatusPageId()
  return pageId !== undefined
    && Number(page.id) === pageId
    && page.custom_domain === hqSupportStatusHostname
    && (page.access_type == null || page.access_type === 'public')
}
