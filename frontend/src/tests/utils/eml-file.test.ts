import { isEmlFile } from '@utils/eml-file'

describe('isEmlFile', () => {
  it('accepts .eml in any letter case', () => {
    expect(isEmlFile({ name: 'mail.eml' })).toBe(true)
    expect(isEmlFile({ name: 'MAIL.EML' })).toBe(true)
  })

  it('rejects other files', () => {
    expect(isEmlFile({ name: 'mail.txt' })).toBe(false)
    expect(isEmlFile({ name: 'eml' })).toBe(false)
  })
})
