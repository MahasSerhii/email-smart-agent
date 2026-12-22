import { fireEvent, screen, waitFor } from '@testing-library/react'

import { TemplateForm } from '@components/ManageDialog/TemplateForm'
import { LABELS } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

const REFERENCES = { sources: [], tones: [], labels: LABELS }

describe('TemplateForm badge', () => {
  it('sends the chosen badge with the instruction', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    renderWithProviders(
      <TemplateForm
        idPrefix="t"
        nameMax={80}
        contentMax={500}
        references={REFERENCES}
        busy={false}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    )
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Store' } })
    fireEvent.change(screen.getByLabelText('Prompt (how to reply)'), {
      target: { value: 'Offer a jacket' },
    })
    fireEvent.change(screen.getByLabelText('Badge when matched'), {
      target: { value: LABELS[0]?.id },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'Store',
      content: 'Offer a jacket',
      triggers: [],
      labelId: LABELS[0]?.id,
      replyText: '',
      replyTextEnabled: false,
    })
  })

  it('clears the badge when none is chosen', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    renderWithProviders(
      <TemplateForm
        idPrefix="t"
        nameMax={80}
        contentMax={500}
        references={REFERENCES}
        busy={false}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    )
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'A' } })
    fireEvent.change(screen.getByLabelText('Prompt (how to reply)'), { target: { value: 'B' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0]?.[0].labelId).toBeNull()
  })

  it('keeps the reply text off until it is written and switched on', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    renderWithProviders(
      <TemplateForm
        idPrefix="t"
        nameMax={80}
        contentMax={500}
        references={REFERENCES}
        busy={false}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    )
    const toggle = screen.getByRole('switch', { name: 'Use the reply text as data' })
    expect(toggle).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'A' } })
    fireEvent.change(screen.getByLabelText('Prompt (how to reply)'), { target: { value: 'B' } })
    fireEvent.change(screen.getByLabelText('Reply text (facts or wording the agent may use)'), {
      target: { value: 'We ship in 2 days' },
    })
    fireEvent.click(toggle)
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      replyText: 'We ship in 2 days',
      replyTextEnabled: true,
    })
  })
})
