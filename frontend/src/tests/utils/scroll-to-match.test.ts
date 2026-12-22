import { selectMatch } from '@utils/scroll-to-match'

describe('selectMatch', () => {
  it('focuses the box, selects the match and scrolls to it', () => {
    const box = document.createElement('textarea')
    box.value = 'first line\nsecond cv line'
    document.body.append(box)
    Object.defineProperty(box, 'clientHeight', { value: 100 })
    selectMatch(box, 18, 2)
    expect(document.activeElement).toBe(box)
    expect([box.selectionStart, box.selectionEnd]).toEqual([18, 20])
    expect(box.scrollTop).toBe(0)
    box.remove()
  })
})
