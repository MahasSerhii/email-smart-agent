import { fireEvent, screen, waitFor } from '@testing-library/react'

import { AttachmentPicker } from '@components/AttachmentPicker/AttachmentPicker'

import { renderWithProviders } from '../../helpers/render'

describe('AttachmentPicker', () => {
  it('passes supported files on', async () => {
    const onPick = vi.fn()
    renderWithProviders(<AttachmentPicker existingCount={0} onPick={onPick} />)
    const file = new File(['x'], 'notes.txt')
    fireEvent.change(screen.getByLabelText('Attach files'), { target: { files: [file] } })
    await waitFor(() => expect(onPick).toHaveBeenCalledWith([file]))
  })

  it('explains why a file was refused', async () => {
    const onPick = vi.fn()
    renderWithProviders(<AttachmentPicker existingCount={0} onPick={onPick} />)
    fireEvent.change(screen.getByLabelText('Attach files'), {
      target: { files: [new File(['x'], 'run.exe')] },
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('Use PDF, DOCX')
    expect(onPick).not.toHaveBeenCalled()
  })
})
