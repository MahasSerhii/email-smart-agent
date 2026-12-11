import { buildRawEmail, isEmailPartsComplete } from '@utils/raw-email'

describe('raw email', () => {
  it('builds headers, a blank line and the body', () => {
    expect(buildRawEmail({ from: 'a@b.cz', subject: 'Hi', body: ' Hello ' })).toBe(
      'From: a@b.cz\nSubject: Hi\n\nHello',
    )
  })

  it('keeps a header on a single line so nothing can be injected', () => {
    const raw = buildRawEmail({ from: 'a@b.cz', subject: 'Hi\nBcc: x@y.cz', body: 'x' })
    expect(raw.split('\n')[1]).toBe('Subject: Hi Bcc: x@y.cz')
  })

  it('needs all three parts', () => {
    expect(isEmailPartsComplete({ from: 'a', subject: 's', body: 'b' })).toBe(true)
    expect(isEmailPartsComplete({ from: 'a', subject: ' ', body: 'b' })).toBe(false)
    expect(isEmailPartsComplete({ from: 'a', subject: 's', body: '' })).toBe(false)
  })
})
