import { fireEvent, screen, waitFor } from '@testing-library/react'

import { ModelsPanel } from '@components/ModelsPanel/ModelsPanel'
import type { ModelsView } from '@generated/openapi'
import type { useModels } from '@hooks/useModels'

import { MODELS_VIEW } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

const state = (models: ModelsView | null, isPending = false) =>
  ({
    models,
    error: null,
    isLoaded: true,
    refresh: vi.fn().mockResolvedValue(undefined),
    action: {
      run: vi.fn().mockResolvedValue(undefined),
      isPending,
      error: null,
      clearError: vi.fn(),
    },
  }) as unknown as ReturnType<typeof useModels>

describe('ModelsPanel', () => {
  it('lists the installed models and saves a new chat model', async () => {
    const current = state(MODELS_VIEW)
    renderWithProviders(<ModelsPanel state={current} />)
    const select = screen.getByLabelText('Chat model')
    expect(screen.getAllByRole('option', { name: 'mistral:7b' }).length).toBeGreaterThan(0)
    fireEvent.change(select, { target: { value: 'mistral:7b' } })
    await waitFor(() =>
      expect(current.action.run).toHaveBeenCalledWith({
        chatModel: 'mistral:7b',
        visionModel: '',
      }),
    )
  })

  it('saves the image model and keeps the chat model', async () => {
    const current = state(MODELS_VIEW)
    renderWithProviders(<ModelsPanel state={current} />)
    fireEvent.change(screen.getByLabelText('Image model'), {
      target: { value: 'llama3.2-vision' },
    })
    await waitFor(() =>
      expect(current.action.run).toHaveBeenCalledWith({
        chatModel: 'qwen2.5:7b',
        visionModel: 'llama3.2-vision',
      }),
    )
  })

  it('tells the user when the provider did not answer', () => {
    renderWithProviders(
      <ModelsPanel state={state({ ...MODELS_VIEW, available: [], reachable: false })} />,
    )
    expect(screen.getByRole('alert')).toHaveTextContent('did not answer')
  })

  it('explains that no model is installed', () => {
    renderWithProviders(<ModelsPanel state={state({ ...MODELS_VIEW, available: [] })} />)
    expect(screen.getByText(/no models installed/)).toBeInTheDocument()
  })

  it('keeps the current model selectable even when it is not in the list', () => {
    renderWithProviders(<ModelsPanel state={state({ ...MODELS_VIEW, chatModel: 'custom:1b' })} />)
    expect(screen.getByLabelText('Chat model')).toHaveValue('custom:1b')
  })

  it('refreshes the list on demand', () => {
    const current = state(MODELS_VIEW)
    renderWithProviders(<ModelsPanel state={current} />)
    fireEvent.click(screen.getByRole('button', { name: 'Refresh the list' }))
    expect(current.refresh).toHaveBeenCalledTimes(1)
  })
})
