import { fireEvent, screen, waitFor } from '@testing-library/react'

import { ReplyRulesPanel } from '@components/ReplyRulesPanel/ReplyRulesPanel'
import type { ReplyRulesView } from '@generated/openapi'
import * as requests from '@requests/reply-rules.requests'

import { renderWithProviders } from '../../helpers/render'

vi.mock('@requests/reply-rules.requests')

const mockRules = (rules: ReplyRulesView) => {
  vi.mocked(requests.fetchReplyRules).mockResolvedValue(rules)
  vi.mocked(requests.saveReplyRules).mockImplementation(async (next) => next)
}

describe('ReplyRulesPanel', () => {
  it('shows both switches on by default', async () => {
    mockRules({ requireData: true, holdingReply: true })
    renderWithProviders(<ReplyRulesPanel />)
    const switches = await screen.findAllByRole('switch')
    expect(switches).toHaveLength(2)
    expect(switches[0]).toHaveAttribute('aria-checked', 'true')
    expect(screen.getByText(/manager will answer later/i)).toBeInTheDocument()
  })

  it('saves the rule when the first switch is turned off and hides the holding switch', async () => {
    mockRules({ requireData: true, holdingReply: true })
    renderWithProviders(<ReplyRulesPanel />)
    fireEvent.click((await screen.findAllByRole('switch'))[0] as HTMLElement)
    await waitFor(() =>
      expect(requests.saveReplyRules).toHaveBeenCalledWith({
        requireData: false,
        holdingReply: true,
      }),
    )
  })

  it('explains that nothing is drafted when the holding reply is off', async () => {
    mockRules({ requireData: true, holdingReply: false })
    renderWithProviders(<ReplyRulesPanel />)
    expect(await screen.findByText(/No draft is created/)).toBeInTheDocument()
  })

  it('hides the holding switch when the data rule is off', async () => {
    mockRules({ requireData: false, holdingReply: true })
    renderWithProviders(<ReplyRulesPanel />)
    await screen.findAllByRole('switch')
    expect(screen.getAllByRole('switch')).toHaveLength(1)
  })
})
