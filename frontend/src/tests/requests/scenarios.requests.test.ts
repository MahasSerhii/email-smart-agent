import {
  createScenario,
  deleteScenario,
  fetchScenarios,
  testScenario,
  updateScenario,
} from '@requests/scenarios.requests'
import type { ScenarioRequest } from '@generated/openapi'

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e'
const VIEW = {
  id: ID,
  name: 'Order lookup',
  kind: 'fetch',
  enabled: true,
  url: 'https://api.example.com/orders',
  authHeader: null,
  hasSecret: false,
  categories: [],
  urgencies: [],
  languages: [],
  mailboxId: null,
  keyword: '',
}
const INPUT: ScenarioRequest = {
  name: 'Order lookup',
  kind: 'fetch',
  enabled: true,
  url: 'https://api.example.com/orders',
  authHeader: null,
  authSecret: null,
  categories: [],
  urgencies: [],
  languages: [],
  mailboxId: null,
  keyword: '',
}

afterEach(() => vi.unstubAllGlobals())

const stub = (response: Response) => {
  const mock = vi.fn<typeof fetch>(async () => response)
  vi.stubGlobal('fetch', mock)
  return mock
}

describe('scenario requests', () => {
  it('lists, creates and replaces scenarios', async () => {
    stub(Response.json({ scenarios: [VIEW] }))
    expect((await fetchScenarios()).scenarios).toHaveLength(1)
    const create = stub(Response.json(VIEW))
    await createScenario(INPUT)
    expect(create.mock.calls[0]?.[1]?.method).toBe('POST')
    const replace = stub(Response.json(VIEW))
    await updateScenario(ID, INPUT)
    expect(replace.mock.calls[0]?.[1]?.method).toBe('PUT')
    expect(String(replace.mock.calls[0]?.[0])).toContain(`/api/scenarios/${ID}`)
  })

  it('deletes and tests a scenario', async () => {
    const del = stub(new Response(null, { status: 204 }))
    await deleteScenario(ID)
    expect(del.mock.calls[0]?.[1]?.method).toBe('DELETE')
    stub(Response.json({ ok: true, status: 200, result: '{}' }))
    expect(await testScenario(ID)).toEqual({ ok: true, status: 200, result: '{}' })
  })
})
