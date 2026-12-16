import { useCallback, useMemo, useState } from 'react'

export const useEmailSelection = (ids: string[]) => {
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
  const selected = useMemo(() => new Set(ids.filter((id) => picked.has(id))), [ids, picked])
  const toggle = useCallback(
    (id: string) =>
      setPicked((current) => {
        const next = new Set(current)
        if (next.has(id)) next.delete(id)
        else next.add(id)
        return next
      }),
    [],
  )
  const toggleAll = useCallback(
    (checked: boolean) => setPicked(checked ? new Set(ids) : new Set()),
    [ids],
  )
  const clear = useCallback(() => setPicked(new Set()), [])
  return useMemo(
    () => ({
      selected,
      count: selected.size,
      allSelected: ids.length > 0 && selected.size === ids.length,
      toggle,
      toggleAll,
      clear,
    }),
    [selected, ids.length, toggle, toggleAll, clear],
  )
}
