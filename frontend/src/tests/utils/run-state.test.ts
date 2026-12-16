import {
  hasRunInProgress,
  isDraftOpen,
  isFinishedRun,
  isRunInProgress,
  needsPerson,
} from '@utils/run-state'

describe('run state', () => {
  it('knows which runs are still going', () => {
    expect(isRunInProgress('queued')).toBe(true)
    expect(isRunInProgress('running')).toBe(true)
    expect(isRunInProgress('completed')).toBe(false)
    expect(isRunInProgress(null)).toBe(false)
    expect(isRunInProgress(undefined)).toBe(false)
  })

  it('knows when a run is waiting for a person', () => {
    expect(needsPerson('escalated')).toBe(true)
    expect(needsPerson('failed')).toBe(true)
    expect(needsPerson('completed')).toBe(false)
    expect(needsPerson(null)).toBe(false)
  })

  it('finds a running email in a list', () => {
    expect(hasRunInProgress([{ runStatus: 'completed' }, { runStatus: 'running' }])).toBe(true)
    expect(hasRunInProgress([{ runStatus: 'failed' }, { runStatus: null }])).toBe(false)
  })

  it('knows when a draft still needs a decision', () => {
    expect(isDraftOpen('pending')).toBe(true)
    expect(isDraftOpen('approved')).toBe(false)
    expect(isDraftOpen(null)).toBe(false)
  })

  it('knows when a run is finished', () => {
    expect(isFinishedRun('escalated')).toBe(true)
    expect(isFinishedRun('queued')).toBe(false)
    expect(isFinishedRun(null)).toBe(false)
  })
})
