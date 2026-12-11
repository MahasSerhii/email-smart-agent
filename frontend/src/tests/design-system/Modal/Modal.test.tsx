import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import { Modal } from '@design-system/Modal/Modal'

describe('Modal', () => {
  it('renders nothing while closed', () => {
    render(
      <Modal open={false} title="T" closeLabel="Close" onClose={vi.fn()}>
        body
      </Modal>,
    )
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('closes on Escape and on the close button', () => {
    const onClose = vi.fn()
    render(
      <Modal open title="T" closeLabel="Close" onClose={onClose}>
        body
      </Modal>,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})

describe('Modal layout', () => {
  it('keeps the title and close button outside the scrolling body', () => {
    render(
      <Modal open title="Title" closeLabel="Close" onClose={vi.fn()}>
        <p>content</p>
      </Modal>,
    )
    const body = screen.getByText('content').parentElement
    expect(body).toHaveClass('overflow-y-auto')
    expect(body?.contains(screen.getByRole('heading', { name: 'Title' }))).toBe(false)
    expect(body?.contains(screen.getByRole('button', { name: 'Close' }))).toBe(false)
    expect(screen.getByRole('dialog')).toHaveClass('overflow-hidden')
  })
})
