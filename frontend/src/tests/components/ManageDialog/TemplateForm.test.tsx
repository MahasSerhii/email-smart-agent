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
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'Offer a jacket' } })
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
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'B' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalled())
    expect(onSubmit.mock.calls[0]?.[0].labelId).toBeNull()
  })
})
