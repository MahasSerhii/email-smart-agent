import { act, fireEvent, screen } from '@testing-library/react'

import { InboxToolbar } from '@components/InboxToolbar/InboxToolbar'
import { EmailView, SortOrder } from '@constants/api.enums'
import { DEFAULT_EMAIL_QUERY, type EmailQuery } from '@requests/emails.requests'

import { OVERVIEW } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

afterEach(() => vi.useRealTimers())

const show = (query: EmailQuery = DEFAULT_EMAIL_QUERY) => {
  const onChange = vi.fn()
  const onEmptyTrash = vi.fn().mockResolvedValue(undefined)
  renderWithProviders(
    <InboxToolbar
      query={query}
      overview={OVERVIEW}
      emptyingTrash={false}
      onChange={onChange}
      onEmptyTrash={onEmptyTrash}
    />,
  )
  return { onChange, onEmptyTrash }
}

describe('InboxToolbar', () => {
  it('changes the sort order', () => {
    const { onChange } = show()
    fireEvent.click(screen.getByRole('button', { name: 'Newest first' }))
    expect(onChange).toHaveBeenCalledWith({ order: SortOrder.Asc })
  })

  it('sends the search text after a short pause', () => {
    vi.useFakeTimers()
    const { onChange } = show()
    fireEvent.change(screen.getByLabelText('Search emails'), { target: { value: 'refund' } })
    expect(onChange).not.toHaveBeenCalled()
    act(() => {
      vi.advanceTimersByTime(300)
    })
    expect(onChange).toHaveBeenCalledWith({ search: 'refund' })
  })

  it('empties the trash only from the trash view', () => {
    const { onEmptyTrash } = show({ ...DEFAULT_EMAIL_QUERY, view: EmailView.Trash })
    fireEvent.click(screen.getByRole('button', { name: 'Empty trash' }))
    expect(onEmptyTrash).toHaveBeenCalledTimes(1)
  })
})
