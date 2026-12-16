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
        rules: { ...POLICY.rules, ignoreDomains: ['spam.com', 'news.org'] },
      }),
    )
  })
})
