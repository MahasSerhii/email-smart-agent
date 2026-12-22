import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { AgentPolicyPanel } from '@components/AgentPolicyPanel/AgentPolicyPanel'
import type { AgentPolicyView } from '@generated/openapi'
import * as requests from '@requests/agent-policy.requests'

import { renderWithProviders } from '../../helpers/render'

const POLICY: AgentPolicyView = {
  prompt: 'Only items.',
  replyLanguage: null,
  rules: {
    ignoreKeywords: ['delivery'],
    ignoreDomains: [],
    acceptKeywords: [],
    acceptDomains: [],
  },
}

describe('AgentPolicyPanel', () => {
  it('shows the saved policy', async () => {
    vi.spyOn(requests, 'fetchAgentPolicy').mockResolvedValue(POLICY)
    renderWithProviders(<AgentPolicyPanel />)
    expect(await screen.findByDisplayValue('Only items.')).toBeInTheDocument()
    expect(screen.getByLabelText('Ignore keywords')).toHaveValue('delivery')
  })

  it('saves the prompt, a fixed language and the lists', async () => {
    vi.spyOn(requests, 'fetchAgentPolicy').mockResolvedValue(POLICY)
    const save = vi.spyOn(requests, 'saveAgentPolicy').mockResolvedValue(POLICY)
    renderWithProviders(<AgentPolicyPanel />)
    await userEvent.selectOptions(await screen.findByLabelText('Reply language'), 'cs')
    await userEvent.type(screen.getByLabelText('Ignore domains'), 'spam.com, news.org')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith({
        prompt: 'Only items.',
        replyLanguage: 'cs',
        signOff: '',
        strictFacts: true,
        rules: { ...POLICY.rules, ignoreDomains: ['spam.com', 'news.org'] },
      }),
    )
  })

  it('saves the sign-off typed by the owner', async () => {
    vi.spyOn(requests, 'fetchAgentPolicy').mockResolvedValue(POLICY)
    const save = vi.spyOn(requests, 'saveAgentPolicy').mockResolvedValue(POLICY)
    renderWithProviders(<AgentPolicyPanel />)
    await userEvent.type(await screen.findByLabelText('Sign-off'), ' Northpath team ')
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith(expect.objectContaining({ signOff: 'Northpath team' })),
    )
  })

  it('saves the never-invent switch turned off', async () => {
    vi.spyOn(requests, 'fetchAgentPolicy').mockResolvedValue(POLICY)
    const save = vi.spyOn(requests, 'saveAgentPolicy').mockResolvedValue(POLICY)
    renderWithProviders(<AgentPolicyPanel />)
    const toggle = await screen.findByRole('switch', { name: 'Never invent details' })
    expect(toggle).toBeChecked()
    await userEvent.click(toggle)
    await userEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(save).toHaveBeenCalledWith(expect.objectContaining({ strictFacts: false })),
    )
  })
})
