import { fireEvent, screen, waitFor } from '@testing-library/react'

import { PriorityManager } from '@components/PriorityManager/PriorityManager'

import { renderWithProviders } from '../../helpers/render'

const SETTINGS = {
  rules: [
    {
      id: '0f8fad5b-d9cb-469f-a165-70867728950e',
      kind: 'keywords',
      name: 'Urgent words',
      score: 30,
      keywords: ['urgent', 'refund'],
      enabled: true,
    },
  ],
  levels: [
    { id: '1f8fad5b-d9cb-469f-a165-70867728950e', name: 'Critical', color: 'red', minScore: 60 },
  ],
}

const json = (body: object, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const stubFetch = () => {
  const mock = vi.fn<typeof fetch>(async (_url, init) => {
    if (init?.method === 'POST')
      return json({ ...SETTINGS.rules[0], id: '2f8fad5b-d9cb-469f-a165-70867728950e' }, 201)
    return json(SETTINGS)
  })
  vi.stubGlobal('fetch', mock)
  return mock
}

afterEach(() => vi.unstubAllGlobals())

describe('PriorityManager', () => {
  it('lists the rules with their points and the levels with their minimum', async () => {
    stubFetch()
    renderWithProviders(<PriorityManager />)
    expect(await screen.findByText('Urgent words (+30)')).toBeInTheDocument()
    expect(screen.getByText('Critical')).toBeInTheDocument()
    expect(screen.getByText('From 60 points')).toBeInTheDocument()
  })

  it('adds a rule with a score and words', async () => {
    const mock = stubFetch()
    renderWithProviders(<PriorityManager />)
    await screen.findByText('Urgent words (+30)')
    fireEvent.click(screen.getByRole('button', { name: 'Add rule' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Legal' } })
    fireEvent.change(screen.getByLabelText('Words, separated by commas'), {
      target: { value: 'lawyer, court' },
    })
    fireEvent.change(screen.getByLabelText('Points (can be negative)'), { target: { value: '50' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => {
      const post = mock.mock.calls.find(([, init]) => init?.method === 'POST')
      expect(post).toBeDefined()
      expect(JSON.parse(String(post?.[1]?.body))).toEqual({
        kind: 'keywords',
        name: 'Legal',
        score: 50,
        keywords: ['lawyer', 'court'],
        enabled: true,
      })
    })
  })

  it('does not save a rule with a score that is not a whole number', async () => {
    stubFetch()
    renderWithProviders(<PriorityManager />)
    await screen.findByText('Urgent words (+30)')
    fireEvent.click(screen.getByRole('button', { name: 'Add rule' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Legal' } })
    fireEvent.change(screen.getByLabelText('Points (can be negative)'), { target: { value: 'x' } })
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled()
  })
})
