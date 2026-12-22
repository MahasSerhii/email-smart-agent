import { screen } from '@testing-library/react'

import { EmbeddingModelInfo } from '@components/EmbeddingModelInfo/EmbeddingModelInfo'

import { renderWithProviders } from '../../helpers/render'

describe('EmbeddingModelInfo', () => {
  it('shows the connected model, its status, the reason and the install steps', () => {
    renderWithProviders(<EmbeddingModelInfo model="bge-m3" state="ready" />)
    expect(screen.getByText('bge-m3')).toBeInTheDocument()
    expect(screen.getByText('Installed and ready')).toBeInTheDocument()
    expect(screen.getByText(/Why you need it/)).toBeInTheDocument()
    expect(screen.getByText(/ollama pull bge-m3/)).toBeInTheDocument()
    expect(screen.getByText(/make eval-retrieval/)).toBeInTheDocument()
  })

  it('says word search only when no model is set', () => {
    renderWithProviders(<EmbeddingModelInfo model="" state="not_set" />)
    expect(screen.getByText('None (word search only)')).toBeInTheDocument()
    expect(screen.getByText('Not set')).toBeInTheDocument()
  })

  it('warns when the model is missing on the provider', () => {
    renderWithProviders(<EmbeddingModelInfo model="bge-m3" state="not_installed" />)
    expect(screen.getByText('Not installed on the provider')).toBeInTheDocument()
  })

  it('warns when the provider cannot be reached', () => {
    renderWithProviders(<EmbeddingModelInfo model="bge-m3" state="unreachable" />)
    expect(screen.getByText('Provider not reachable')).toBeInTheDocument()
  })
})
