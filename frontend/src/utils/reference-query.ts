import { ReferenceMarker } from '@constants/api.enums'

export interface ReferenceQuery {
  marker: ReferenceMarker
  query: string
  start: number
}

export interface InsertedReference {
  text: string
  caret: number
}

const MARKERS: readonly ReferenceMarker[] = [ReferenceMarker.Source, ReferenceMarker.Tone]
const MARKER_LENGTH = 2

export const findReferenceQuery = (text: string, caret: number): ReferenceQuery | null => {
  const before = text.slice(0, caret)
  const wordStart = Math.max(before.lastIndexOf(' '), before.lastIndexOf('\n')) + 1
  const word = before.slice(wordStart)
  const marker = MARKERS.find((candidate) => word.startsWith(candidate))
  if (!marker) return null
  const query = word.slice(MARKER_LENGTH)
  if (query.includes(ReferenceMarker.Source) || query.includes(ReferenceMarker.Tone)) return null
  return { marker, query, start: wordStart }
}

export const insertReference = (
  text: string,
  found: ReferenceQuery,
  caret: number,
  name: string,
): InsertedReference => {
  const inserted = `${found.marker}${name} `
  const after = text.slice(caret)
  return {
    text: `${text.slice(0, found.start)}${inserted}${after}`,
    caret: found.start + inserted.length,
  }
}

export const filterNames = (names: readonly string[], query: string): string[] => {
  const needle = query.toLowerCase()
  return names.filter((name) => name.toLowerCase().includes(needle))
}
