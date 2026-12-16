import { Locale } from '@constants/api.enums'
import { buildForwardDraft, forwardSubject } from '@utils/email-forward'

const EMAIL = {
  sender: 'Jana <jana@example.cz>',
  subject: 'Order',
  receivedAt: '2026-12-13T10:00:00Z',
  body: 'Where is it?',
}

describe('forwardSubject', () => {
  it('adds the prefix once, whatever the letter case', () => {
    expect(forwardSubject('Order')).toBe('Fwd: Order')
    expect(forwardSubject('Fwd: Order')).toBe('Fwd: Order')
    expect(forwardSubject('FWD: order')).toBe('FWD: order')
  })
})

describe('buildForwardDraft', () => {
  it('leaves two empty lines to type in and then quotes the message', () => {
    const draft = buildForwardDraft(EMAIL, Locale.En)
    const lines = draft.body.split('\n')
    expect(lines.slice(0, 2)).toEqual(['', ''])
    expect(lines[2]).toBe('---------- Forwarded message ----------')
    expect(lines[3]).toBe('From: Jana <jana@example.cz>')
    expect(lines[5]).toBe('Subject: Order')
    expect(draft.body.endsWith('Where is it?')).toBe(true)
    expect(draft.subject).toBe('Fwd: Order')
  })
})
