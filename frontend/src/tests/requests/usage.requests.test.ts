import * as http from '@requests/http'
import { fetchUsageSummary } from '@requests/usage.requests'

afterEach(() => vi.restoreAllMocks())

describe('fetchUsageSummary', () => {
  it('reads the usage route and passes the abort signal', async () => {
    const spy = vi.spyOn(http, 'get').mockResolvedValue({})
    const controller = new AbortController()
    await fetchUsageSummary(controller.signal)
    expect(spy).toHaveBeenCalledWith('/api/usage', expect.anything(), {
      signal: controller.signal,
    })
  })
})
