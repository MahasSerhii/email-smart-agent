import { render, screen } from '@testing-library/react'

import { Hide, Show } from '@design-system/Show/Show'

describe('Show / Hide', () => {
  it('renders children when truthy and passes the value to render functions', () => {
    render(<Show when="value">{(text) => <p>{`got ${text}`}</p>}</Show>)
    expect(screen.getByText('got value')).toBeInTheDocument()
  })

  it('renders fallback when falsy', () => {
    render(
      <Show when={null} fallback={<p>fallback</p>}>
        <p>content</p>
      </Show>,
    )
    expect(screen.getByText('fallback')).toBeInTheDocument()
    expect(screen.queryByText('content')).toBeNull()
  })

  it('Hide removes children', () => {
    render(
      <Hide when>
        <p>hidden</p>
      </Hide>,
    )
    expect(screen.queryByText('hidden')).toBeNull()
  })
})
