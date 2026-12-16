import { replySubject } from '@utils/reply-subject'

describe('replySubject', () => {
  it('adds the prefix once', () => {
    expect(replySubject('Order')).toBe('Re: Order')
    expect(replySubject('Re: Order')).toBe('Re: Order')
    expect(replySubject('RE:Order')).toBe('RE:Order')
  })
})
