import { z } from 'zod'

import { SESSION_HEADER } from '@constants/api.constants'

import { get, remove } from '@requests/http'

const respond = (body: object): Response => new Response(JSON.stringify(body), { status: 200 })

describe('http helpers', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('sends the same anonymous visitor id with every request', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () => respond({ ok: true }))
    vi.stubGlobal('fetch', fetchMock)
    await get('/api/emails', z.object({ ok: z.boolean() }))
    await remove('/api/emails/1')
    const ids = fetchMock.mock.calls.map(
      ([, init]) => (init?.headers as Record<string, string>)[SESSION_HEADER],
    )
    expect(ids[0]).toMatch(/^[0-9a-f-]{36}$/)
    expect(ids[1]).toBe(ids[0])
  })
})
