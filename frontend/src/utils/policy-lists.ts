export const toLines = (text: string): string[] =>
  text
    .split(/\r?\n|,/)
    .map((line) => line.trim())
    .filter((line) => line !== '')

export const fromLines = (items: readonly string[]): string => items.join('\n')
