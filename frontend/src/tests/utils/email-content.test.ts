import { hasMarkup, isRiskyContent } from '@utils/email-content'

describe('hasMarkup', () => {
  it.each([
    ['<svg onload="x()"></svg>'],
    ['hello <b>world</b>'],
    ['<img src=x onerror=alert(1)>'],
    ['<!DOCTYPE html><p>hi</p>'],
    ['<br/>'],
  ])('flags %s', (text) => expect(hasMarkup(text)).toBe(true))

  it.each([['Plain text'], ['3 < 5 and 7 > 2'], ['mail me at <jana@example.cz>'], ['']])(
    'leaves %s alone',
    (text) => expect(hasMarkup(text)).toBe(false),
  )
})

describe('isRiskyContent', () => {
  it('is risky with attachments or markup', () => {
    expect(isRiskyContent('plain', 1)).toBe(true)
    expect(isRiskyContent('<b>x</b>', 0)).toBe(true)
    expect(isRiskyContent('plain', 0)).toBe(false)
  })
})
