import { fireEvent, screen, waitFor } from '@testing-library/react'

import { CommentsSection } from '@components/CommentsSection/CommentsSection'
import type { useEmailComments } from '@hooks/useEmailComments'

import { confirmDeletion, renderWithProviders } from '../../helpers/render'

const action = () => ({
  run: vi.fn().mockResolvedValue(undefined),
  isPending: false,
  error: null,
  clearError: vi.fn(),
})

const show = () => {
  const comments = {
    comments: [
      {
        id: 'c1',
        body: 'Call back',
        createdAt: '2026-12-10T09:00:00Z',
        updatedAt: '2026-12-10T09:00:00Z',
      },
    ],
    add: action(),
    edit: action(),
    remove: action(),
    error: null,
  }
  renderWithProviders(
    <CommentsSection comments={comments as unknown as ReturnType<typeof useEmailComments>} />,
  )
  return comments
}

describe('CommentsSection', () => {
  it('adds a comment and clears the field', async () => {
    const comments = show()
    const field = screen.getByLabelText('Write a note for your team')
    fireEvent.change(field, { target: { value: 'New note' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add comment' }))
    await waitFor(() => expect(comments.add.run).toHaveBeenCalledWith('New note'))
    await waitFor(() => expect(field).toHaveValue(''))
  })

  it('edits an existing comment', async () => {
    const comments = show()
    fireEvent.click(screen.getByRole('button', { name: 'Edit comment' }))
    const field = screen.getByLabelText('Write a note for your team')
    expect(field).toHaveValue('Call back')
    fireEvent.change(field, { target: { value: 'Call back today' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save comment' }))
    await waitFor(() => expect(comments.edit.run).toHaveBeenCalledWith('c1', 'Call back today'))
  })

  it('deletes a comment after a confirmation', async () => {
    const comments = show()
    fireEvent.click(screen.getByRole('button', { name: 'Delete comment' }))
    expect(comments.remove.run).not.toHaveBeenCalled()
    confirmDeletion()
    await waitFor(() => expect(comments.remove.run).toHaveBeenCalledWith('c1'))
  })
})
