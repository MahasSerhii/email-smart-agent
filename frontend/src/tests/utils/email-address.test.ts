import { isValidAddress } from '@utils/email-address'

describe('isValidAddress', () => {
  it.each(['a@b.cz', ' boss@example.com '])('accepts %s', (value) =>
    expect(isValidAddress(value)).toBe(true),
  )
  it.each(['', 'plain', 'a@b', 'a b@c.cz', '<a@b.cz>', '@b.cz'])('rejects %s', (value) =>
    expect(isValidAddress(value)).toBe(false),
  )
})
