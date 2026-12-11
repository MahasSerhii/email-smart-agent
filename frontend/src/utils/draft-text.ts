const normalize = (text: string): string => text.replace(/\r\n/g, '\n').trim()

export const isDraftChanged = (original: string, current: string): boolean =>
  normalize(original) !== normalize(current)

export const toNullable = (text: string): string | null => {
  const trimmed = text.trim()
  return trimmed === '' ? null : trimmed
}

export const appendDictation = (current: string, transcript: string): string => {
  const addition = transcript.trim()
  if (addition === '') return current
  if (current.trim() === '') return addition
  return `${current.replace(/\s+$/, '')} ${addition}`
}
