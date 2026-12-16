import { fireEvent, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { AdvancedSearch } from '@components/AdvancedSearch/AdvancedSearch'
import { EmailView } from '@constants/api.enums'
import { DEFAULT_EMAIL_QUERY } from '@requests/emails.requests'
import { DEFAULT_FILTERS } from '@utils/email-filters'

import { renderWithProviders } from '../../helpers/render'

const show = () => {
  const onApply = vi.fn()
  renderWithProviders(<AdvancedSearch query={DEFAULT_EMAIL_QUERY} onApply={onApply} />)
  return onApply
}

describe('AdvancedSearch', () => {
  it('applies the typed filters and the folder to search in', () => {
    const onApply = show()
    fireEvent.change(screen.getByLabelText('From'), { target: { value: 'ann' } })
    fireEvent.change(screen.getByLabelText('Has the words'), { target: { value: 'refund' } })
    fireEvent.change(screen.getByLabelText('Search in'), { target: { value: EmailView.All } })
    fireEvent.click(screen.getByRole('checkbox', { name: 'Has attachments' }))
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(onApply).toHaveBeenCalledWith({
      view: EmailView.All,
      filters: { ...DEFAULT_FILTERS, sender: 'ann', hasWords: 'refund', hasAttachment: true },
    })
  })

  it('clears every filter', () => {
    const onApply = show()
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'order' } })
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(onApply).toHaveBeenCalledWith({ filters: DEFAULT_FILTERS })
  })
})
