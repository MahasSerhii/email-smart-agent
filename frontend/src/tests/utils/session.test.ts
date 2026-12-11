import { SESSION_STORAGE_KEY } from '@constants/app.constants'

import { getSessionId } from '@utils/session'

describe('getSessionId', () => {
  beforeEach(() => window.localStorage.clear())

  it('creates an id on first use and keeps it afterwards', () => {
    const first = getSessionId()
    expect(first).toMatch(/^[0-9a-f-]{36}$/)
    expect(window.localStorage.getItem(SESSION_STORAGE_KEY)).toBe(first)
    expect(getSessionId()).toBe(first)
  })

  it('reuses an id stored by an earlier visit', () => {
    window.localStorage.setItem(SESSION_STORAGE_KEY, 'stored-id')
    expect(getSessionId()).toBe('stored-id')
  })
})
