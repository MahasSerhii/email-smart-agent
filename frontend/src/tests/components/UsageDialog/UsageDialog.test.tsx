import type { UsageSummary } from '@generated/openapi'
import { fireEvent, render, screen } from '@testing-library/react'

import { I18nProvider } from '@contexts/I18nContext'
import { ToastProvider } from '@contexts/ToastContext'
import * as requests from '@requests/usage.requests'

import { UsageDialog } from '@components/UsageDialog/UsageDialog'

const SUMMARY: UsageSummary = {
  today: { calls: 3, tokensIn: 1200, tokensOut: 300, costUsd: 0.0123 },
  month: { calls: 10, tokensIn: 5000, tokensOut: 900, costUsd: 0.5 },
  monthByKind: [
    { kind: 'chat', calls: 4, tokensIn: 3000, tokensOut: 900, costUsd: 0.4 },
    { kind: 'transcription', calls: 6, tokensIn: 2000, tokensOut: 0, costUsd: 0.1 },
  ],
  monthByModel: [
    { model: 'gpt-4o-mini', kind: 'chat', calls: 4, tokensIn: 3000, tokensOut: 900, costUsd: 0.4 },
    {
      model: 'whisper-1',
      kind: 'transcription',
      calls: 6,
      tokensIn: 2000,
      tokensOut: 0,
      costUsd: 0.1,
    },
  ],
  daily: [
    { day: '2026-12-08', calls: 0, tokensIn: 0, tokensOut: 0, costUsd: 0 },
    { day: '2026-12-09', calls: 3, tokensIn: 1200, tokensOut: 300, costUsd: 0.0123 },
  ],
  monthlyBudgetUsd: 5,
}

const renderDialog = (onClose = vi.fn()) =>
  render(
    <I18nProvider>
      <ToastProvider>
        <UsageDialog open onClose={onClose} />
      </ToastProvider>
    </I18nProvider>,
  )

afterEach(() => vi.restoreAllMocks())

describe('UsageDialog', () => {
  it('shows today, this month, the kinds and the budget', async () => {
    vi.spyOn(requests, 'fetchUsageSummary').mockResolvedValue(SUMMARY)
    renderDialog()
    expect(await screen.findByText('Today')).toBeInTheDocument()
    expect(screen.getByText('This month')).toBeInTheDocument()
    expect(screen.getByText('1,200')).toBeInTheDocument()
    expect(screen.getAllByText('Reading and drafting').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Dictation').length).toBeGreaterThan(0)
    expect(screen.getByText('gpt-4o-mini')).toBeInTheDocument()
    expect(screen.getByText('whisper-1')).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Tokens per day, input and output' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'Tokens this month by model' })).toBeInTheDocument()
    expect(screen.getByText('Budget: 0.5000 of 5.0000 USD used this month.')).toBeInTheDocument()
  })

  it('hides the budget line when no budget is set', async () => {
    vi.spyOn(requests, 'fetchUsageSummary').mockResolvedValue({ ...SUMMARY, monthlyBudgetUsd: 0 })
    renderDialog()
    await screen.findByText('Today')
    expect(screen.queryByText(/Budget:/)).not.toBeInTheDocument()
  })

  it('explains an empty month instead of drawing empty charts', async () => {
    const empty = { calls: 0, tokensIn: 0, tokensOut: 0, costUsd: 0 }
    vi.spyOn(requests, 'fetchUsageSummary').mockResolvedValue({
      ...SUMMARY,
      today: empty,
      month: empty,
      monthByKind: [],
      monthByModel: [],
    })
    renderDialog()
    expect(await screen.findByText(/No model calls yet/)).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('shows a loading line first', () => {
    vi.spyOn(requests, 'fetchUsageSummary').mockReturnValue(new Promise(() => undefined))
    renderDialog()
    expect(screen.getByText('Loading usage...')).toBeInTheDocument()
  })

  it('closes with the close button', async () => {
    vi.spyOn(requests, 'fetchUsageSummary').mockResolvedValue(SUMMARY)
    const onClose = vi.fn()
    renderDialog(onClose)
    await screen.findByText('Today')
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
