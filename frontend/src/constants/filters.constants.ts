import type { MessageKey } from '@locales'

export enum SizeOperator {
  Larger = 'larger',
  Smaller = 'smaller',
}

export enum SizeUnit {
  Kb = 'kb',
  Mb = 'mb',
}

export enum DateWithin {
  Day = '1',
  ThreeDays = '3',
  Week = '7',
  TwoWeeks = '14',
  Month = '30',
  TwoMonths = '60',
  SixMonths = '180',
  Year = '365',
}

export const SIZE_OPERATOR_LABELS: Record<SizeOperator, MessageKey> = {
  [SizeOperator.Larger]: 'filters.larger',
  [SizeOperator.Smaller]: 'filters.smaller',
}

export const SIZE_UNIT_BYTES: Record<SizeUnit, number> = {
  [SizeUnit.Kb]: 1024,
  [SizeUnit.Mb]: 1024 * 1024,
}

export const SIZE_UNIT_LABELS: Record<SizeUnit, MessageKey> = {
  [SizeUnit.Kb]: 'filters.kb',
  [SizeUnit.Mb]: 'filters.mb',
}

export const DATE_WITHIN_LABELS: Record<DateWithin, MessageKey> = {
  [DateWithin.Day]: 'filters.within.day',
  [DateWithin.ThreeDays]: 'filters.within.threeDays',
  [DateWithin.Week]: 'filters.within.week',
  [DateWithin.TwoWeeks]: 'filters.within.twoWeeks',
  [DateWithin.Month]: 'filters.within.month',
  [DateWithin.TwoMonths]: 'filters.within.twoMonths',
  [DateWithin.SixMonths]: 'filters.within.sixMonths',
  [DateWithin.Year]: 'filters.within.year',
}
