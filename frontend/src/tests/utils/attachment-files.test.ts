import { ATTACHMENT_MAX_BYTES, MAX_ATTACHMENTS } from '@constants/app.constants'
import { checkAttachments, formatFileSize } from '@utils/attachment-files'

const file = (name: string, size = 10) =>
  new File([new Uint8Array(size)], name, { type: 'application/octet-stream' })

describe('checkAttachments', () => {
  it('accepts supported files', () => {
    const files = [file('a.pdf'), file('b.DOCX'), file('c.png'), file('d.txt')]
    expect(checkAttachments(files, 0)).toEqual({ accepted: files, error: null })
  })

  it('rejects unsupported types', () => {
    expect(checkAttachments([file('a.exe')], 0).error).toBe('attachments.unsupported')
  })

  it('rejects files over the size limit', () => {
    const big = file('big.pdf', ATTACHMENT_MAX_BYTES + 1)
    expect(checkAttachments([big], 0).error).toBe('attachments.tooLarge')
  })

  it('counts files that are already attached', () => {
    expect(checkAttachments([file('a.txt')], MAX_ATTACHMENTS).error).toBe('attachments.tooMany')
    expect(checkAttachments([file('a.txt')], MAX_ATTACHMENTS - 1).error).toBeNull()
  })
})

describe('formatFileSize', () => {
  it('shows kilobytes and megabytes', () => {
    expect(formatFileSize(10)).toBe('1 KB')
    expect(formatFileSize(2048)).toBe('2 KB')
    expect(formatFileSize(3 * 1024 * 1024)).toBe('3.0 MB')
  })
})
