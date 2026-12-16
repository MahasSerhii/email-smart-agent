import { fireEvent, screen, waitFor } from '@testing-library/react'

import { SourcesPanel } from '@components/SourcesPanel/SourcesPanel'
import { SourceKind } from '@constants/api.enums'
import type { SourceView } from '@generated/openapi'
import type { useSources } from '@hooks/useSources'

import { confirmDeletion, renderWithProviders } from '../../helpers/render'

const PRICE_LIST: SourceView = {
  id: '0b88594d-6b96-454e-8eab-4b0f2c7a1c11',
  name: 'Price list',
  filename: 'Price list.xlsx',
  contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  kind: SourceKind.Spreadsheet,
  sizeBytes: 2048,
  chars: 120,
  enabled: true,
  createdAt: '2026-12-13T10:00:00Z',
}

const action = () => ({
  run: vi.fn().mockResolvedValue(undefined),
  isPending: false,
  error: null,
  clearError: vi.fn(),
})

const state = (sources: SourceView[]) =>
  ({
    sources,
    error: null,
    isLoaded: true,
    isBusy: false,
    add: action(),
    addUrl: action(),
    toggle: action(),
    remove: action(),
    refresh: vi.fn().mockResolvedValue(undefined),
  }) as unknown as ReturnType<typeof useSources>

describe('SourcesPanel', () => {
  it('explains that nothing is added yet', () => {
    renderWithProviders(<SourcesPanel state={state([])} />)
    expect(screen.getByText('No data sources yet.')).toBeInTheDocument()
  })

  it('lists a source and turns it off', async () => {
    const current = state([PRICE_LIST])
    renderWithProviders(<SourcesPanel state={current} />)
    expect(screen.getByText('Price list')).toBeInTheDocument()
    expect(screen.getByText('Spreadsheet')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('switch', { name: 'In use' }))
    await waitFor(() => expect(current.toggle.run).toHaveBeenCalledWith(PRICE_LIST.id, false))
  })

  it('opens a dialog with two cards: upload files and add a web page', () => {
    renderWithProviders(<SourcesPanel state={state([])} />)
    expect(screen.queryByRole('dialog')).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Add new' }))
    expect(screen.getByRole('dialog', { name: 'Add a data source' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Upload files' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Web page' })).toBeInTheDocument()
  })

  it('removes a source', async () => {
    const current = state([PRICE_LIST])
    renderWithProviders(<SourcesPanel state={current} />)
    fireEvent.click(screen.getByRole('button', { name: 'Remove Price list' }))
    expect(current.remove.run).not.toHaveBeenCalled()
    confirmDeletion()
    await waitFor(() => expect(current.remove.run).toHaveBeenCalledWith(PRICE_LIST.id))
  })

  it('sends the picked files to be added', async () => {
    const current = state([])
    renderWithProviders(<SourcesPanel state={current} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add new' }))
    const file = new File(['a,b'], 'prices.csv', { type: 'text/csv' })
    fireEvent.change(screen.getByLabelText('Choose files'), { target: { files: [file] } })
    await waitFor(() => expect(current.add.run).toHaveBeenCalledWith([file], expect.any(Function)))
  })

  it('opens the text of a source, lets you edit it and saves it', async () => {
    const calls: { url: string; method: string; body: string }[] = []
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push({
          url: String(url),
          method: init?.method ?? 'GET',
          body: String(init?.body ?? ''),
        })
        const text = calls.length === 1 ? 'item;price' : 'item;price;vat'
        return new Response(JSON.stringify({ ...PRICE_LIST, text, chars: text.length }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        })
      }),
    )
    renderWithProviders(<SourcesPanel state={state([PRICE_LIST])} />)
    fireEvent.click(screen.getByRole('button', { name: 'Edit Price list' }))
    const box = await screen.findByRole('textbox', { name: 'Text' })
    expect(box).toHaveValue('item;price')
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
    fireEvent.change(box, { target: { value: 'item;price;vat' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(calls.at(-1)?.method).toBe('PUT'))
    expect(JSON.parse(calls.at(-1)?.body ?? '{}')).toEqual({
      name: 'Price list',
      text: 'item;price;vat',
    })
    vi.unstubAllGlobals()
  })

  it('indexes a web page address and opens its text', async () => {
    const sources = state([])
    renderWithProviders(<SourcesPanel state={sources} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add new' }))
    const index = screen.getByRole('button', { name: 'Index' })
    expect(index).toBeDisabled()
    fireEvent.change(screen.getByRole('textbox', { name: 'Web page address' }), {
      target: { value: 'https://shop.example.com/policy' },
    })
    expect(index).toBeEnabled()
    fireEvent.click(index)
    await waitFor(() =>
      expect(sources.addUrl.run).toHaveBeenCalledWith(
        'https://shop.example.com/policy',
        expect.any(Function),
      ),
    )
  })

  it('shows the processing note while the page is read', () => {
    const sources = state([])
    sources.addUrl.isPending = true
    renderWithProviders(<SourcesPanel state={sources} />)
    fireEvent.click(screen.getByRole('button', { name: 'Add new' }))
    expect(screen.getByText(/Reading the page/)).toBeInTheDocument()
  })
})
