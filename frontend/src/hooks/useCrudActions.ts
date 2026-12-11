import { useCallback, useMemo } from 'react'

import { useAsyncAction } from './useAsyncAction'

export interface CrudApi<Input, Changes> {
  create: (input: Input) => Promise<unknown>
  update: (id: string, changes: Changes) => Promise<unknown>
  remove: (id: string) => Promise<void>
}

export const useCrudActions = <Input, Changes>(
  api: CrudApi<Input, Changes>,
  onChanged: () => Promise<void>,
) => {
  const create = useCallback(
    async (input: Input) => {
      await api.create(input)
      await onChanged()
    },
    [api, onChanged],
  )
  const update = useCallback(
    async (id: string, changes: Changes) => {
      await api.update(id, changes)
      await onChanged()
    },
    [api, onChanged],
  )
  const remove = useCallback(
    async (id: string) => {
      await api.remove(id)
      await onChanged()
    },
    [api, onChanged],
  )
  const createAction = useAsyncAction(create)
  const updateAction = useAsyncAction(update)
  const removeAction = useAsyncAction(remove)
  const error = createAction.error ?? updateAction.error ?? removeAction.error
  return useMemo(
    () => ({ create: createAction, update: updateAction, remove: removeAction, error }),
    [createAction, updateAction, removeAction, error],
  )
}
