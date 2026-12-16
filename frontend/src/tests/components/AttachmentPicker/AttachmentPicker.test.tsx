import { fireEvent, screen, waitFor } from '@testing-library/react'

import {
  AttachmentPicker,
  AttachmentPickerStyle,
} from '@components/AttachmentPicker/AttachmentPicker'

import { renderWithProviders } from '../../helpers/render'

describe('AttachmentPicker', () => {
  it('renders the same Add new button as the settings lists in add style', () => {
    renderWithProviders(
      <AttachmentPicker
        pickerStyle={AttachmentPickerStyle.Add}
        existingCount={0}
        onPick={vi.fn()}
      />,
    )
    expect(screen.getByRole('button', { name: 'Add new' })).toBeInTheDocument()
  })

  it('passes supported files on', async () => {
    const onPick = vi.fn()
    renderWithProviders(<AttachmentPicker existingCount={0} onPick={onPick} />)
    const file = new File(['x'], 'notes.txt')
    fireEvent.change(screen.getByLabelText('Choose files'), { target: { files: [file] } })
    await waitFor(() => expect(onPick).toHaveBeenCalledWith([file]))
  })

  it('explains why a file was refused', async () => {
    const onPick = vi.fn()
    renderWithProviders(<AttachmentPicker existingCount={0} onPick={onPick} />)
    fireEvent.change(screen.getByLabelText('Choose files'), {
      target: { files: [new File(['x'], 'run.exe')] },
    })
    expect(await screen.findByRole('alert')).toHaveTextContent('Use PDF, Word, Excel')
    expect(onPick).not.toHaveBeenCalled()
  })
})
