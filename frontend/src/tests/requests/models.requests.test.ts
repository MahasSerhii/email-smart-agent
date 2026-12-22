import { fetchModels, selectModels } from '@requests/models.requests'

const VIEW = {
  chatModel: 'a',
  visionModel: '',
  available: ['a'],
  reachable: true,
  embeddingModel: 'bge-m3',
  embeddingState: 'ready',
}

const stubFetch = () => {
  const mock = vi.fn<typeof fetch>(async () => Response.json(VIEW))
  vi.stubGlobal('fetch', mock)
  return mock
}

afterEach(() => vi.unstubAllGlobals())

describe('models requests', () => {
  it('reads the models from the models route', async () => {
    const mock = stubFetch()
    expect(await fetchModels()).toEqual(VIEW)
    expect(String(mock.mock.calls[0]?.[0])).toContain('/api/models')
  })

  it('puts the chosen models', async () => {
    const mock = stubFetch()
    await selectModels({ chatModel: 'a', visionModel: '' })
    expect(mock.mock.calls[0]?.[1]?.method).toBe('PUT')
    expect(JSON.parse(String(mock.mock.calls[0]?.[1]?.body))).toEqual({
      chatModel: 'a',
      visionModel: '',
    })
  })
})
