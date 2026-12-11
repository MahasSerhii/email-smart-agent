import { addAttachments, deleteAttachment } from '@requests/attachments.requests'

const ID = '0f8fad5b-d9cb-469f-a165-70867728950e'

afterEach(() => vi.unstubAllGlobals())

describe('attachment requests', () => {
  it('uploads files as multipart form data', async () => {
    const mock = vi.fn<typeof fetch>(async () =>
      Response.json({
        attachments: [
          {
            id: ID,
            filename: 'a.txt',
            kind: 'text',
            contentType: 'text/plain',
            sizeBytes: 1,
            preview: 'x',
            createdAt: '2026-12-10T08:30:00Z',
          },
        ],
      }),
    )
    vi.stubGlobal('fetch', mock)
    const result = await addAttachments(ID, [new File(['x'], 'a.txt')])
    expect(result.attachments[0]?.filename).toBe('a.txt')
    const [url, init] = mock.mock.calls[0] ?? []
    expect(String(url)).toContain(`/api/emails/${ID}/attachments`)
    expect(init?.body).toBeInstanceOf(FormData)
    expect((init?.body as FormData).getAll('files')).toHaveLength(1)
  })

  it('deletes an attachment', async () => {
    const mock = vi.fn<typeof fetch>(async () => new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', mock)
    await deleteAttachment(ID)
    expect(mock.mock.calls[0]?.[1]?.method).toBe('DELETE')
    expect(String(mock.mock.calls[0]?.[0])).toContain(`/api/attachments/${ID}`)
  })
})
