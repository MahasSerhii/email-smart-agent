export const formatPoints = (score: number): string => (score > 0 ? `+${score}` : `${score}`)

export const parseKeywords = (text: string): string[] =>
  Array.from(
    new Set(
      text
        .split(',')
        .map((word) => word.trim())
        .filter(Boolean),
    ),
  )

export const parseScore = (text: string): number | null => {
  const value = Number(text)
  return text.trim() !== '' && Number.isInteger(value) ? value : null
}
