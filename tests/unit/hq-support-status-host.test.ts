import { expect, test } from 'bun:test'
import { AsyncResource } from 'node:async_hooks'
import process from 'node:process'
import { enterRequestScope, installRequestScope } from '@stacksjs/config'
import { hqSupportStatusHostname, hqSupportStatusPageId, permitsHqSupportStatusPage, publicStatusPageSelector } from '../../app/Support/hqSupportStatusHost'
import { statusPageRequestHost } from '../../app/Support/statusPageRequestHost'

test('binds the dedicated hostname to the configured public page and leaves other origins available', () => {
  const previous = process.env.STATUSHQ_HQ_SUPPORT_PAGE_ID
  const page = { id: 25, custom_domain: hqSupportStatusHostname, access_type: 'public' }
  try {
    delete process.env.STATUSHQ_HQ_SUPPORT_PAGE_ID
    expect(permitsHqSupportStatusPage(hqSupportStatusHostname, page)).toBe(false)
    expect(publicStatusPageSelector(hqSupportStatusHostname, 'hq-support')).toBeNull()
    process.env.STATUSHQ_HQ_SUPPORT_PAGE_ID = '25'
    expect(permitsHqSupportStatusPage('STATUS.HQ.SUPPORT:443', page)).toBe(true)
    expect(publicStatusPageSelector(hqSupportStatusHostname, 'hq-support')).toEqual({ column: 'id', value: 25 })
    expect(publicStatusPageSelector(hqSupportStatusHostname, 'other')).toBeNull()
    expect(publicStatusPageSelector('statushq.org', 'other')).toEqual({ column: 'slug', value: 'other' })
    expect(permitsHqSupportStatusPage(hqSupportStatusHostname, { ...page, id: 26 })).toBe(false)
    expect(permitsHqSupportStatusPage(hqSupportStatusHostname, { ...page, custom_domain: 'other.example' })).toBe(false)
    expect(permitsHqSupportStatusPage(hqSupportStatusHostname, { ...page, access_type: 'password' })).toBe(false)
    expect(permitsHqSupportStatusPage('statushq.org', { id: 26 })).toBe(true)
    process.env.STATUSHQ_HQ_SUPPORT_PAGE_ID = '25/other'
    expect(() => hqSupportStatusPageId()).toThrow('STATUSHQ_HQ_SUPPORT_PAGE_ID must be a positive status page ID.')
  }
  finally {
    if (previous === undefined) delete process.env.STATUSHQ_HQ_SUPPORT_PAGE_ID
    else process.env.STATUSHQ_HQ_SUPPORT_PAGE_ID = previous
  }
})

test('reads the gateway hostname from each rendered request', () => {
  installRequestScope()
  const renderingContext = globalThis as typeof globalThis & { __stxServeContext?: { request: Request } }
  for (const hostname of ['STATUS.HQ.SUPPORT.:443', 'statushq.org']) {
    new AsyncResource('statusPageRender').runInAsyncScope(() => {
      const request = new Request('http://127.0.0.1:3000/', { headers: { 'x-forwarded-host': hostname } })
      enterRequestScope(request)
      renderingContext.__stxServeContext = { request }
      expect(statusPageRequestHost('127.0.0.1:3000')).toBe(hostname === 'statushq.org' ? 'statushq.org' : hqSupportStatusHostname)
    })
  }
})
