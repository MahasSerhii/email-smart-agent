import { primaryStatus } from '@utils/primary-status'
import { StatusSlot } from '@constants/status-slot.constants'

describe('primaryStatus', () => {
  it('puts a failure or a hand-over first even when a draft exists', () => {
    expect(primaryStatus('escalated', 'pending', 'open')).toBe(StatusSlot.Run)
    expect(primaryStatus('failed', null, null)).toBe(StatusSlot.Run)
  })

  it('prefers the draft state over a finished run', () => {
    expect(primaryStatus('completed', 'approved', 'open')).toBe(StatusSlot.Draft)
    expect(primaryStatus('completed', 'pending', null)).toBe(StatusSlot.Draft)
  })

  it('falls back to the run, then the thread status', () => {
    expect(primaryStatus('running', null, 'open')).toBe(StatusSlot.Run)
    expect(primaryStatus(null, null, 'open')).toBe(StatusSlot.Thread)
    expect(primaryStatus(null, null, null)).toBe(StatusSlot.None)
  })
})
