export const findMatches = (text: string, query: string): number[] => {
  const needle = query.trim().toLowerCase()
  if (needle === '') return []
  const haystack = text.toLowerCase()
  const found: number[] = []
  for (
    let at = haystack.indexOf(needle);
    at !== -1;
    at = haystack.indexOf(needle, at + needle.length)
  ) {
    found.push(at)
  }
  return found
}

export const stepIndex = (current: number, total: number, direction: 1 | -1): number =>
  total === 0 ? 0 : (current + direction + total) % total
