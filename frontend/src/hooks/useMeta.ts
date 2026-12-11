import type { MetaResponse } from '@generated/openapi'

import { fetchMeta } from '@requests/meta.requests'

import { useRemoteData } from './useRemoteData'

export const useMeta = (): { meta: MetaResponse | null; error: Error | null } => {
  const { data, error } = useRemoteData(fetchMeta, true)
  return { meta: data, error }
}
