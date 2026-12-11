const PAD_LENGTH = 2
const MS_PER_DAY = 86_400_000

const pad = (value: number): string => String(value).padStart(PAD_LENGTH, '0')

export const toDateInput = (date: Date): string =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

export const daysAgo = (days: number, from: Date = new Date()): Date =>
  new Date(from.getTime() - days * MS_PER_DAY)

export const isPeriodValid = (since: string, until: string): boolean =>
  since === '' || until === '' || since <= until
