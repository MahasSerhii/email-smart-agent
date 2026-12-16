import { SESSION_HEADER } from '@constants/api.constants'
import { EmailSort, EmailStatus, EmailView, SortOrder } from '@constants/api.enums'
import {
  DEFAULT_EMAIL_QUERY,
  createEmail,
  deleteEmail,
  emptyTrash,
  forwardEmail,
  restoreEmail,
  rerunEmail,
  toQueryString,
  trashEmail,
  updateEmailFlags,
  uploadEmail,
} from '@requests/emails.requests'
import { approveDraft, rejectDraft } from '@requests/drafts.requests'
import { DEFAULT_FILTERS } from '@utils/email-filters'

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e'

const jsonResponse = (body: object): Response =>
  new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })

const stubFetch = (response: Response) => {
  const mock = vi.fn<typeof fetch>(async () => response)
  vi.stubGlobal('fetch', mock)
  return mock
}

afterEach(() => vi.unstubAllGlobals())

describe('email requests', () => {
  it('posts a pasted email as JSON with the visitor id', async () => {
    const fetchMock = stubFetch(jsonResponse({ emailIds: [ID] }))
    const result = await createEmail({
      raw: 'Hi',
      toneId: 'tone-1',
      instruction: null,
      referenceUrls: [],
    })
    expect(result.emailIds).toEqual([ID])
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(String(url)).toContain('/api/emails')
    expect(JSON.parse(String(init?.body))).toEqual({
      raw: 'Hi',
      toneId: 'tone-1',
      instruction: null,
      referenceUrls: [],
    })
    expect((init?.headers as Record<string, string>)[SESSION_HEADER]).toBeTruthy()
  })

  it('uploads an .eml file as multipart with the options', async () => {
    const fetchMock = stubFetch(jsonResponse({ emailIds: [ID] }))
    const file = new File(['Subject: Hi'], 'mail.eml', { type: 'message/rfc822' })
    await uploadEmail(file, {
      toneId: 'tone-1',
      instruction: 'be short',
      referenceUrls: [],
      mailboxId: 'box-1',
    })
    const body = fetchMock.mock.calls[0]?.[1]?.body as FormData
    expect(body.get('toneId')).toBe('tone-1')
    expect(body.get('mailboxId')).toBe('box-1')
    expect(body.get('instruction')).toBe('be short')
    expect((body.get('file') as File).name).toBe('mail.eml')
  })

  it('leaves the instruction out of the upload when it is empty', async () => {
    const fetchMock = stubFetch(jsonResponse({ emailIds: [ID] }))
    await uploadEmail(new File(['x'], 'a.eml'), {
      toneId: null,
      instruction: null,
      referenceUrls: [],
    })
    const body = fetchMock.mock.calls[0]?.[1]?.body as FormData
    expect(body.has('instruction')).toBe(false)
  })

  it('accepts an empty answer when running the agent again', async () => {
    stubFetch(new Response(null, { status: 202 }))
    await expect(
      rerunEmail('a', { toneId: 'tone-1', instruction: null, referenceUrls: [] }),
    ).resolves.toBeUndefined()
  })

  it('deletes an email', async () => {
    const fetchMock = stubFetch(new Response(null, { status: 204 }))
    await deleteEmail('a')
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('DELETE')
  })
})

describe('email actions', () => {
  it('builds the list query with only the filters that are set', () => {
    const query = {
      view: EmailView.Important,
      mailboxId: 'box-1',
      labelId: null,
      search: '  refund ',
      sort: EmailSort.Urgency,
      order: SortOrder.Asc,
      status: EmailStatus.Approved,
      filters: DEFAULT_FILTERS,
    }
    const params = new URLSearchParams(toQueryString(query))
    expect(Object.fromEntries(params)).toEqual({
      view: 'important',
      sort: 'urgency',
      order: 'asc',
      mailboxId: 'box-1',
      q: 'refund',
      status: 'approved',
    })
  })

  it('adds the advanced filters to the list query', () => {
    const query = {
      ...DEFAULT_EMAIL_QUERY,
      filters: { ...DEFAULT_FILTERS, sender: 'ann', hasAttachment: true },
    }
    const params = Object.fromEntries(new URLSearchParams(toQueryString(query)))
    expect(params).toMatchObject({ from: 'ann', hasAttachment: 'true' })
  })

  it.each([
    ['trash', () => trashEmail('a'), '/trash', 'POST'],
    ['restore', () => restoreEmail('a'), '/restore', 'POST'],
    ['empty trash', () => emptyTrash(), '/empty-trash', 'POST'],
    ['flags', () => updateEmailFlags('a', { starred: true }), '/api/emails/a', 'PATCH'],
  ])('sends %s to the right route', async (_name, call, path, method) => {
    const fetchMock = stubFetch(new Response(null, { status: 204 }))
    await call()
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain(path)
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe(method)
  })
})

describe('draft requests', () => {
  const review = {
    draft: {
      id: ID,
      subject: 's',
      body: 'b',
      originalBody: 'b',
      status: 'approved',
      rejectReason: null,
      reviewedAt: null,
    },
    outbox: null,
  }

  it('approves with the edited body', async () => {
    const fetchMock = stubFetch(jsonResponse(review))
    await approveDraft('d', 'new text')
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ body: 'new text' })
  })

  it('rejects with a reason', async () => {
    const fetchMock = stubFetch(jsonResponse(review))
    await rejectDraft('d', null)
    expect(JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body))).toEqual({ reason: null })
  })
})

describe('forwardEmail', () => {
  it('posts the address and note to the forward route', async () => {
    const fetchMock = stubFetch(
      jsonResponse({
        id: ID,
        toAddress: 'boss@example.com',
        subject: 'Fwd: x',
        body: 'x',
        createdAt: '2026-12-13T10:00:00Z',
        sendAt: null,
        sentAt: null,
        status: 'saved',
        origin: 'manual',
      }),
    )
    const item = await forwardEmail('a', {
      toAddress: 'boss@example.com',
      subject: 'Fwd: x',
      body: 'x',
    })
    expect(item.toAddress).toBe('boss@example.com')
    expect(String(fetchMock.mock.calls[0]?.[0])).toContain('/api/emails/a/forward')
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('POST')
  })
})
