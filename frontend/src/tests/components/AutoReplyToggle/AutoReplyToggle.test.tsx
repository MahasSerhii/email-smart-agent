import { fireEvent, screen, waitFor } from '@testing-library/react'

import { AutoReplyToggle } from '@components/AutoReplyToggle/AutoReplyToggle'

import { renderWithProviders } from '../../helpers/render'

const respond = (enabled: boolean) =>
  new Response(JSON.stringify({ enabled }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })

describe('AutoReplyToggle', () => {
  afterEach(() => vi.restoreAllMocks())

  it('shows the saved state and turns auto reply on', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(respond(false))
      .mockResolvedValueOnce(respond(true))
    renderWithProviders(<AutoReplyToggle />)
    const toggle = await screen.findByRole('switch', { name: 'Manual (drafts wait for approval)' })
    await waitFor(() => expect(toggle).toBeEnabled())
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    fireEvent.click(toggle)
    fireEvent.click(await screen.findByRole('button', { name: 'Turn on' }))
    await waitFor(() => expect(toggle).toHaveAttribute('aria-checked', 'true'))
    const body = JSON.parse(String(fetchMock.mock.calls[1]?.[1]?.body))
    expect(body).toEqual({ enabled: true })
  })

  it('is blocked while the change is saving', async () => {
    let finish: (value: Response) => void = () => undefined
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(respond(false))
      .mockReturnValueOnce(new Promise<Response>((resolve) => (finish = resolve)))
    renderWithProviders(<AutoReplyToggle />)
    const toggle = await screen.findByRole('switch', { name: 'Manual (drafts wait for approval)' })
    await waitFor(() => expect(toggle).toBeEnabled())
    fireEvent.click(toggle)
    fireEvent.click(await screen.findByRole('button', { name: 'Turn on' }))
    await waitFor(() => expect(toggle).toBeDisabled())
    finish(respond(true))
    await waitFor(() => expect(toggle).toBeEnabled())
  })
})
