import { fireEvent, screen } from '@testing-library/react'

import { DictatedTextarea } from '@components/DictatedTextarea/DictatedTextarea'

import { renderWithProviders } from '../../helpers/render'

describe('DictatedTextarea', () => {
  it('reports typed text', () => {
    const onValueChange = vi.fn()
    renderWithProviders(
      <DictatedTextarea value="" onValueChange={onValueChange} aria-label="Reply" />,
    )
    fireEvent.change(screen.getByLabelText('Reply'), { target: { value: 'Hello' } })
    expect(onValueChange).toHaveBeenCalledWith('Hello')
  })
})
