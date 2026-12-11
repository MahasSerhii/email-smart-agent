import { summarizeJson } from '@utils/json-summary'

describe('summarizeJson', () => {
  it('joins key and value pairs', () => {
    expect(summarizeJson({ orderId: 'ORD-1001', found: true, count: 2 })).toBe(
      'orderId: ORD-1001, found: true, count: 2',
    )
  })

  it('renders null and nested values', () => {
    expect(summarizeJson({ a: null, b: [1, 2], c: { d: 1 } })).toBe('a: null, b: [1,2], c: {"d":1}')
  })

  it('shortens long results', () => {
    const result = summarizeJson({ text: 'x'.repeat(300) }, 40)
    expect(result.length).toBe(40)
    expect(result.endsWith('…')).toBe(true)
  })

  it('returns an empty string for an empty object', () => {
    expect(summarizeJson({})).toBe('')
  })
})
