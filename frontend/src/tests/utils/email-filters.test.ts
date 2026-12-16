import { describe, expect, it } from 'vitest'

import { DateWithin, SizeOperator, SizeUnit } from '@constants/filters.constants'
import {
  DEFAULT_FILTERS,
  countActiveFilters,
  dateRange,
  filterParams,
  sizeInBytes,
} from '@utils/email-filters'

describe('email filters', () => {
  it('sends nothing for the default filters', () => {
    expect(filterParams(DEFAULT_FILTERS)).toEqual({})
    expect(countActiveFilters(DEFAULT_FILTERS)).toBe(0)
  })

  it('trims text fields and maps the words', () => {
    expect(
      filterParams({ ...DEFAULT_FILTERS, sender: ' ann ', hasWords: 'order', notWords: 'spam' }),
    ).toEqual({ from: 'ann', has: 'order', without: 'spam' })
  })

  it('converts the size into bytes for larger and smaller', () => {
    const larger = { ...DEFAULT_FILTERS, sizeValue: '2', sizeUnit: SizeUnit.Mb }
    expect(sizeInBytes(larger)).toBe(2 * 1024 * 1024)
    expect(filterParams(larger)).toEqual({ minSize: String(2 * 1024 * 1024) })
    const smaller = {
      ...DEFAULT_FILTERS,
      sizeValue: '5',
      sizeUnit: SizeUnit.Kb,
      sizeOperator: SizeOperator.Smaller,
    }
    expect(filterParams(smaller)).toEqual({ maxSize: '5120' })
    expect(sizeInBytes({ ...DEFAULT_FILTERS, sizeValue: 'x' })).toBeNull()
    expect(sizeInBytes({ ...DEFAULT_FILTERS, sizeValue: '-1' })).toBeNull()
  })

  it('builds a date range around the chosen date', () => {
    const filters = { ...DEFAULT_FILTERS, date: '2026-12-10', dateWithin: DateWithin.Week }
    expect(dateRange(filters)).toEqual({ from: '2026-12-03', to: '2026-12-17' })
    expect(dateRange({ ...filters, date: '' })).toBeNull()
    expect(dateRange({ ...filters, date: 'nope' })).toBeNull()
  })

  it('counts each active filter once and flags attachments', () => {
    const filters = {
      ...DEFAULT_FILTERS,
      sender: 'a',
      date: '2026-12-10',
      hasAttachment: true,
    }
    expect(filterParams(filters).hasAttachment).toBe('true')
    expect(countActiveFilters(filters)).toBe(3)
  })
})
