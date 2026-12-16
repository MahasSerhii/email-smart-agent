import { useState } from 'react'

import { fireEvent, screen } from '@testing-library/react'

import { ReferenceTextarea } from '@components/ReferenceTextarea/ReferenceTextarea'

import { renderWithProviders } from '../../helpers/render'

const Harness = () => {
  const [value, setValue] = useState('')
  return (
    <ReferenceTextarea
      id="instruction"
      rows={3}
      maxLength={500}
      value={value}
      sources={['Price list', 'Holidays']}
      tones={['Friendly', 'Formal']}
      onChange={setValue}
    />
  )
}

const type = (text: string) => {
  const field = screen.getByRole('textbox')
  fireEvent.change(field, { target: { value: text, selectionStart: text.length } })
  return field
}

describe('ReferenceTextarea', () => {
  it('offers the data sources after // and inserts the chosen one', () => {
    renderWithProviders(<Harness />)
    const field = type('Use //Pri')
    const list = screen.getByRole('listbox', { name: 'Data sources' })
    expect(list).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /Holidays/ })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('option', { name: /Price list/ }))
    expect(field).toHaveValue('Use //Price list ')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('offers the tones after ## and picks with the keyboard', () => {
    renderWithProviders(<Harness />)
    const field = type('##')
    expect(screen.getByRole('listbox', { name: 'Tones' })).toBeInTheDocument()
    fireEvent.keyDown(field, { key: 'ArrowDown' })
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(field).toHaveValue('##Formal ')
  })

  it('closes the list on Escape and shows nothing for plain text', () => {
    renderWithProviders(<Harness />)
    const field = type('//')
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    fireEvent.keyDown(field, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    type('Hello')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
