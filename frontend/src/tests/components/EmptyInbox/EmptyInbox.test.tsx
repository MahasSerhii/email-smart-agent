import { fireEvent, screen } from '@testing-library/react'

import { EmptyInbox } from '@components/EmptyInbox/EmptyInbox'

import { renderWithProviders } from '../../helpers/render'

describe('EmptyInbox', () => {
  it('shows three steps and loads sample emails', () => {
    const onLoadDemo = vi.fn().mockResolvedValue(undefined)
    renderWithProviders(<EmptyInbox isLoading={false} onLoadDemo={onLoadDemo} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: 'Load sample emails' }))
    expect(onLoadDemo).toHaveBeenCalled()
  })
})
