const MIRRORED_STYLES = [
  'boxSizing',
  'width',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'lineHeight',
  'letterSpacing',
  'tabSize',
] as const

export const offsetOfPosition = (box: HTMLTextAreaElement, position: number): number => {
  const mirror = document.createElement('div')
  const computed = window.getComputedStyle(box)
  for (const name of MIRRORED_STYLES) mirror.style[name] = computed[name]
  mirror.style.position = 'absolute'
  mirror.style.visibility = 'hidden'
  mirror.style.whiteSpace = 'pre-wrap'
  mirror.style.overflowWrap = 'break-word'
  mirror.textContent = box.value.slice(0, position)
  const marker = document.createElement('span')
  marker.textContent = '.'
  mirror.append(marker)
  document.body.append(mirror)
  const offset = marker.offsetTop
  mirror.remove()
  return offset
}

export const selectMatch = (box: HTMLTextAreaElement, start: number, length: number): void => {
  box.focus()
  box.setSelectionRange(start, start + length)
  const offset = offsetOfPosition(box, start)
  box.scrollTop = Math.max(0, offset - box.clientHeight / 2)
}
