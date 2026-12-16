import { Locale } from '@constants/api.enums'
import { buildShareText } from '@utils/email-share'

describe('buildShareText', () => {
  it('puts the subject, sender, date and body on separate lines', () => {
    const text = buildShareText(
      {
        sender: 'Jana <jana@example.cz>',
        subject: 'Order',
        receivedAt: '2026-12-13T10:00:00Z',
        body: 'Where is it?',
      },
      Locale.En,
    )
    const lines = text.split('\n')
    expect(lines[0]).toBe('Order')
    expect(lines[1]).toBe('From: Jana <jana@example.cz>')
    expect(lines[2]).toMatch(/^Date: /)
    expect(lines[3]).toBe('')
    expect(lines[4]).toBe('Where is it?')
  })
})
