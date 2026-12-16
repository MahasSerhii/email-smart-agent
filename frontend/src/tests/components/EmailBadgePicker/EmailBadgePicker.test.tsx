import { fireEvent, screen } from '@testing-library/react'

import { EmailBadgePicker } from '@components/EmailBadgePicker/EmailBadgePicker'
import type { useInboxActions } from '@hooks/useInboxActions'

import { LABELS, SUMMARY } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

const makeActions = () => {
  const run = vi.fn().mockResolvedValue(undefined)
  const actions = { flag: { run, isPending: false } } as unknown as ReturnType<
    typeof useInboxActions
  >
  return { actions, run }
}

describe('EmailBadgePicker', () => {
  it('adds a badge to the email', () => {
    const { actions, run } = makeActions()
    renderWithProviders(
      <EmailBadgePicker email={{ ...SUMMARY, labelIds: [] }} labels={LABELS} actions={actions} />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Badge' }))
    fireEvent.click(screen.getByRole('button', { name: 'VIP' }))
    expect(run).toHaveBeenCalledWith(SUMMARY.id, { labelIds: ['label-1'] })
  })

  it('removes a badge that is already set', () => {
    const { actions, run } = makeActions()
    renderWithProviders(
      <EmailBadgePicker
        email={{ ...SUMMARY, labelIds: ['label-1'] }}
        labels={LABELS}
        actions={actions}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Badge' }))
    fireEvent.click(screen.getByRole('button', { name: 'VIP' }))
    expect(run).toHaveBeenCalledWith(SUMMARY.id, { labelIds: [] })
  })

  it('tells where to create badges when there are none', () => {
    const { actions } = makeActions()
    renderWithProviders(<EmailBadgePicker email={SUMMARY} labels={[]} actions={actions} />)
    fireEvent.click(screen.getByRole('button', { name: 'Badge' }))
    expect(screen.getByText(/Create them in Settings/)).toBeInTheDocument()
  })
})
