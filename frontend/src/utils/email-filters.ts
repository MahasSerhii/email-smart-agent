import { DateWithin, SIZE_UNIT_BYTES, SizeOperator, SizeUnit } from '@constants/filters.constants'

export interface EmailFilters {
  sender: string
  subject: string
  hasWords: string
  notWords: string
  sizeOperator: SizeOperator
  sizeValue: string
  sizeUnit: SizeUnit
  dateWithin: DateWithin
  date: string
  hasAttachment: boolean
}

export const DEFAULT_FILTERS: EmailFilters = {
  sender: '',
  subject: '',
  hasWords: '',
  notWords: '',
  sizeOperator: SizeOperator.Larger,
  sizeValue: '',
  sizeUnit: SizeUnit.Mb,
  dateWithin: DateWithin.Day,
  date: '',
  hasAttachment: false,
}

const MS_PER_DAY = 86_400_000
const ISO_DATE_LENGTH = 10

const isoDate = (time: number): string => new Date(time).toISOString().slice(0, ISO_DATE_LENGTH)

export const sizeInBytes = (filters: EmailFilters): number | null => {
  const value = Number(filters.sizeValue)
  if (filters.sizeValue.trim() === '' || !Number.isFinite(value) || value < 0) return null
  return Math.round(value * SIZE_UNIT_BYTES[filters.sizeUnit])
}

export const dateRange = (filters: EmailFilters): { from: string; to: string } | null => {
  if (filters.date === '') return null
  const center = Date.parse(`${filters.date}T00:00:00Z`)
  if (Number.isNaN(center)) return null
  const span = Number(filters.dateWithin) * MS_PER_DAY
  return { from: isoDate(center - span), to: isoDate(center + span) }
}

export const filterParams = (filters: EmailFilters): Record<string, string> => {
  const params: Record<string, string> = {}
  const text: [string, string][] = [
    ['from', filters.sender],
    ['subject', filters.subject],
    ['has', filters.hasWords],
    ['without', filters.notWords],
  ]
  text.forEach(([key, value]) => {
    if (value.trim()) params[key] = value.trim()
  })
  const bytes = sizeInBytes(filters)
  if (bytes !== null) {
    params[filters.sizeOperator === SizeOperator.Larger ? 'minSize' : 'maxSize'] = String(bytes)
  }
  const range = dateRange(filters)
  if (range) {
    params.dateFrom = range.from
    params.dateTo = range.to
  }
  if (filters.hasAttachment) params.hasAttachment = 'true'
  return params
}

export const countActiveFilters = (filters: EmailFilters): number =>
  Object.keys(filterParams(filters)).filter((key) => key !== 'dateTo').length
