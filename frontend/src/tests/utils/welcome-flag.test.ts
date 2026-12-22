import { WELCOME_STORAGE_KEY } from '@constants/app.constants'

import { clearWelcomeDone, isWelcomeDone, markWelcomeDone } from '@utils/welcome-flag'

describe('welcome flag', () => {
  beforeEach(() => window.localStorage.clear())

  it('is not done on the first visit', () => {
    expect(isWelcomeDone()).toBe(false)
  })

  it('remembers that the welcome was answered', () => {
    markWelcomeDone()
    expect(isWelcomeDone()).toBe(true)
    expect(window.localStorage.getItem(WELCOME_STORAGE_KEY)).not.toBeNull()
  })

  it('can be cleared so the welcome shows again', () => {
    markWelcomeDone()
    clearWelcomeDone()
    expect(isWelcomeDone()).toBe(false)
  })

  it('works when the storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    markWelcomeDone()
    expect(isWelcomeDone()).toBe(true)
    clearWelcomeDone()
    expect(isWelcomeDone()).toBe(false)
    vi.restoreAllMocks()
  })
})
