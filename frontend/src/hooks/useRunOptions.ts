import { useCallback, useMemo, useState } from 'react'

import type { RunOptions } from '@requests/emails.requests'
import { toNullable } from '@utils/draft-text'
import { parseUrlLines } from '@utils/url-lines'

import { NO_VALUE } from '@constants/app.constants'

export const useRunOptions = () => {
  const [toneId, setToneId] = useState(NO_VALUE)
  const [instruction, setInstruction] = useState(NO_VALUE)
  const [referenceUrls, setReferenceUrls] = useState(NO_VALUE)
  const options = useMemo<RunOptions>(
    () => ({
      toneId: toNullable(toneId),
      instruction: toNullable(instruction),
      referenceUrls: parseUrlLines(referenceUrls),
    }),
    [toneId, instruction, referenceUrls],
  )
  const reset = useCallback(() => {
    setInstruction(NO_VALUE)
    setReferenceUrls(NO_VALUE)
  }, [])
  return useMemo(
    () => ({
      toneId,
      instruction,
      referenceUrls,
      options,
      setToneId,
      setInstruction,
      setReferenceUrls,
      reset,
    }),
    [toneId, instruction, referenceUrls, options, reset],
  )
}
