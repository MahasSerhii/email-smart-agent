import { FEEDBACK_STORAGE_KEY } from '@constants/app.constants'

import { readFeedbackState, writeFeedbackState } from '@utils/feedback-storage'

const NOW = 1_700_000_000_000

describe('feedback storage', () => {
  beforeEach(() => window.localStorage.clear())
  afterEach(() => vi.restoreAllMocks())

  it('starts the timer now when nothing is stored', () => {
    expect(readFeedbackState(NOW)).toEqual({ lastPromptAt: NOW, neverShow: false })
  })

  it('reads back what was written', () => {
    writeFeedbackState({ lastPromptAt: 5, neverShow: true })
    expect(readFeedbackState(NOW)).toEqual({ lastPromptAt: 5, neverShow: true })
  })

  it('falls back to a fresh state for broken or wrong data', () => {
    for (const stored of ['not json', '{"lastPromptAt":"x","neverShow":false}', '[]', 'null']) {
      window.localStorage.setItem(FEEDBACK_STORAGE_KEY, stored)
      expect(readFeedbackState(NOW)).toEqual({ lastPromptAt: NOW, neverShow: false })
    }
  })

  it('works when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(readFeedbackState(NOW).lastPromptAt).toBe(NOW)
    expect(() => writeFeedbackState({ lastPromptAt: 1, neverShow: false })).not.toThrow()
  })
})
