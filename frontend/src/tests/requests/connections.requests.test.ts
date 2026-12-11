import { syncMailbox, testConnection } from '@requests/connections.requests'

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e'

afterEach(() => vi.unstubAllGlobals())

const stub = (response: Response) => {
  const mock = vi.fn<typeof fetch>(async () => response)
  vi.stubGlobal('fetch', mock)
  return mock
}

describe('connection requests', () => {
  it('tests the saved login', async () => {
    const mock = stub(new Response(null, { status: 204 }))
    await testConnection(ID)
    expect(String(mock.mock.calls[0]?.[0])).toContain(`/api/mailboxes/${ID}/connection/test`)
    expect(mock.mock.calls[0]?.[1]?.method).toBe('POST')
  })

  it('syncs everything or only a period', async () => {
    stub(Response.json({ fetched: 2, limitReached: false }))
    expect(await syncMailbox(ID)).toEqual({ fetched: 2, limitReached: false })
    const mock = stub(Response.json({ fetched: 1, limitReached: false }))
    await syncMailbox(ID, { since: '2026-11-01', until: null })
    expect(JSON.parse(String(mock.mock.calls[0]?.[1]?.body))).toEqual({
      since: '2026-11-01',
      until: null,
    })
  })
})
