import { useRef } from 'react'

import { fireEvent, screen } from '@testing-library/react'

import { SourceTextSearch } from '@components/SourceEditor/SourceTextSearch'
import { renderWithProviders } from '../../helpers/render'

const TEXT = 'Download CV here. Another cv link. Last CV'

const Harness = () => {
  const ref = useRef<HTMLTextAreaElement>(null)
  return (
    <>
      <SourceTextSearch text={TEXT} target={ref} />
      <textarea ref={ref} defaultValue={TEXT} aria-label="box" />
    </>
  )
}

describe('SourceTextSearch', () => {
  it('counts matches and selects them one by one', () => {
    renderWithProviders(<Harness />)
    const box = screen.getByLabelText('box') as HTMLTextAreaElement
    fireEvent.change(screen.getByRole('searchbox', { name: 'Find in text' }), {
      target: { value: 'cv' },
    })
    expect(screen.getByText('1 of 3')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByText('2 of 3')).toBeInTheDocument()
    expect([box.selectionStart, box.selectionEnd]).toEqual([
      TEXT.indexOf('cv'),
      TEXT.indexOf('cv') + 2,
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(screen.getByText('3 of 3')).toBeInTheDocument()
  })

  it('disables the buttons when nothing matches', () => {
    renderWithProviders(<Harness />)
    fireEvent.change(screen.getByRole('searchbox', { name: 'Find in text' }), {
      target: { value: 'zzz' },
    })
    expect(screen.getByText('0 of 0')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled()
  })
})
