import { fireEvent, screen, waitFor } from '@testing-library/react'

import type { BadgeKey } from '@constants/api.enums'
import { ManageDialog } from '@components/ManageDialog/ManageDialog'

import {
  INSTRUCTIONS,
  LABELS,
  MAILBOXES,
  META,
  MODELS_VIEW,
  SCENARIOS,
  TONES,
} from '../../helpers/fixtures'
import { confirmDeletion, renderWithProviders } from '../../helpers/render'

const stubFetch = () => {
  const mock = vi.fn<typeof fetch>(async () =>
    Response.json({
      id: '0f8fad5b-d9cb-469f-a165-70867728950e',
      kind: 'tone',
      name: 'x',
      content: 'y',
      enabled: true,
      isDefault: false,
      triggers: [],
      sourceIds: [],
      toneId: null,
      labelId: null,
      replyText: '',
      replyTextEnabled: false,
    }),
  )
  vi.stubGlobal('fetch', mock)
  return mock
}

const sentBody = (mock: ReturnType<typeof stubFetch>) =>
  JSON.parse(String(mock.mock.calls[0]?.[1]?.body))

afterEach(() => vi.unstubAllGlobals())

const refresh = () => vi.fn().mockResolvedValue(undefined)

const show = () => {
  const templates = {
    tones: TONES,
    instructions: INSTRUCTIONS,
    activeTones: TONES,
    activeInstructions: INSTRUCTIONS,
    error: null,
    isLoaded: true,
    refresh: refresh(),
  }
  const mailboxes = {
    mailboxes: MAILBOXES,
    active: MAILBOXES,
    error: null,
    isLoaded: true,
    refresh: refresh(),
  }
  const labels = { labels: LABELS, error: null, isLoaded: true, refresh: refresh() }
  const scenarios = {
    scenarios: SCENARIOS,
    error: null,
    isLoaded: true,
    refresh: refresh(),
  }
  const models = {
    models: MODELS_VIEW,
    error: null,
    isLoaded: true,
    refresh: refresh(),
    action: {
      run: vi.fn().mockResolvedValue(undefined),
      isPending: false,
      error: null,
      clearError: vi.fn(),
    },
  }
  const action = {
    run: vi.fn().mockResolvedValue(undefined),
    isPending: false,
    error: null,
    clearError: vi.fn(),
  }
  const sources = {
    sources: [],
    error: null,
    isLoaded: true,
    isBusy: false,
    refresh: vi.fn().mockResolvedValue(undefined),
    add: action,
    addUrl: action,
    toggle: action,
    remove: action,
  }
  const badges = {
    hidden: new Set<BadgeKey>(),
    error: null,
    isLoaded: true,
    isBusy: false,
    setVisible: action,
  }
  renderWithProviders(
    <ManageDialog
      open
      meta={META}
      templates={templates}
      mailboxes={mailboxes}
      labels={labels}
      scenarios={scenarios}
      models={models}
      sources={sources}
      badges={badges}
      onOpenEmail={vi.fn()}
      onClose={vi.fn()}
    />,
  )
  return { templates, mailboxes, labels, scenarios, models }
}

describe('ManageDialog', () => {
  it('creates a tone and refreshes the list', async () => {
    const fetchMock = stubFetch()
    const { templates } = show()
    fireEvent.click(screen.getByRole('button', { name: 'Add new' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Playful' } })
    fireEvent.change(screen.getByLabelText('Text'), { target: { value: 'light and funny' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('POST')
    expect(sentBody(fetchMock)).toEqual({
      kind: 'tone',
      name: 'Playful',
      content: 'light and funny',
    })
    await waitFor(() => expect(templates.refresh).toHaveBeenCalled())
  })

  it('hides a tone from the lists', async () => {
    const fetchMock = stubFetch()
    show()
    fireEvent.click(screen.getAllByRole('switch', { name: 'Visible' })[0] as HTMLElement)
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('PATCH')
    expect(sentBody(fetchMock)).toEqual({ enabled: false })
  })

  it('hides a label from the sidebar and the list with one switch', async () => {
    const fetchMock = stubFetch()
    show()
    fireEvent.click(screen.getByRole('tab', { name: 'Labels' }))
    fireEvent.click(screen.getByRole('switch', { name: 'Visible' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('PATCH')
    expect(sentBody(fetchMock)).toMatchObject({ showInSidebar: false, showInList: false })
  })

  it('marks a tone as the default and removes the mark again', async () => {
    const fetchMock = stubFetch()
    show()
    fireEvent.click(screen.getAllByRole('switch', { name: 'Default' })[0] as HTMLElement)
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('PUT')
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/templates/tone-1/default')
    const defaults = screen.getAllByRole('switch', { name: 'Default' })
    expect(defaults[0]).not.toBeChecked()
    expect(defaults[1]).toBeChecked()
    fireEvent.click(defaults[1] as HTMLElement)
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))
    expect(fetchMock.mock.calls[1]?.[1]?.method).toBe('DELETE')
    expect(String(fetchMock.mock.calls[1]?.[0])).toContain('/api/templates/tone-2/default')
  })

  it('deletes a tone', async () => {
    const fetchMock = stubFetch()
    show()
    fireEvent.click(screen.getAllByRole('button', { name: 'Delete' })[0] as HTMLElement)
    confirmDeletion()
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('DELETE')
  })

  it('switches between the tabs', () => {
    show()
    fireEvent.click(screen.getByRole('tab', { name: 'Account' }))
    expect(screen.getByText(/No account is connected/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Labels' }))
    expect(screen.getByText('VIP')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Instructions' }))
    expect(screen.getByText('Offer a call')).toBeInTheDocument()
  })

  it('shows a one-line hint on every tab', () => {
    show()
    const tabs: [string, RegExp][] = [
      ['Tones', /Tones tell the agent how the reply should sound/],
      ['Instructions', /Saved instructions fill the instruction field/],
      ['Account', /The email account used to fetch mail/],
      ['Labels', /Labels are colored badges/],
      ['API scenarios', /A scenario calls an API/],
    ]
    tabs.forEach(([name, hint]) => {
      fireEvent.click(screen.getByRole('tab', { name }))
      expect(screen.getByText(hint)).toBeInTheDocument()
    })
  })

  it('creates a send scenario with the secret header and conditions', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      Response.json({ ...SCENARIOS[0], id: '0f8fad5b-d9cb-469f-a165-70867728950e' }),
    )
    vi.stubGlobal('fetch', fetchMock)
    const { scenarios } = show()
    fireEvent.click(screen.getByRole('tab', { name: 'API scenarios' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add new' }))
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Log reply' } })
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'send' } })
    fireEvent.change(screen.getByLabelText('Address'), {
      target: { value: 'https://api.example.com/replies' },
    })
    fireEvent.change(screen.getByLabelText('Secret header name'), {
      target: { value: 'X-Api-Key' },
    })
    fireEvent.change(screen.getByLabelText('Secret value'), { target: { value: 's3cret' } })
    fireEvent.click(screen.getByRole('checkbox', { name: 'Complaint' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('POST')
    expect(sentBody(fetchMock)).toMatchObject({
      name: 'Log reply',
      kind: 'send',
      url: 'https://api.example.com/replies',
      authHeader: 'X-Api-Key',
      authSecret: 's3cret',
      categories: ['complaint'],
      urgencies: [],
      mailboxId: null,
    })
    await waitFor(() => expect(scenarios.refresh).toHaveBeenCalled())
  })

  it('tests a fetch scenario and shows what the API returned', async () => {
    const fetchMock = vi.fn<typeof fetch>(async () =>
      Response.json({ ok: true, status: 200, result: '{"status":"shipped"}' }),
    )
    vi.stubGlobal('fetch', fetchMock)
    show()
    fireEvent.click(screen.getByRole('tab', { name: 'API scenarios' }))
    fireEvent.click(screen.getByRole('button', { name: 'Test with sample data' }))
    expect(await screen.findByText('The call worked')).toBeInTheDocument()
    expect(screen.getByText('{"status":"shipped"}')).toBeInTheDocument()
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/scenarios/scenario-1/test')
  })
})
