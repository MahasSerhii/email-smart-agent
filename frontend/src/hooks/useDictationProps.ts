import { useCallback, useMemo } from 'react'

import { SPEECH_LANGUAGES } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { DictationLabels } from '@design-system'
import { transcribeAudio } from '@requests/voice.requests'

export const useDictationProps = () => {
  const { locale, t } = useI18n()
  const labels = useMemo<DictationLabels>(
    () => ({
      start: t('dictation.start'),
      stop: t('dictation.stop'),
      listening: t('dictation.listening'),
      unsupported: t('dictation.unsupported'),
      denied: t('dictation.denied'),
      failed: t('dictation.failed'),
      privacy: t('dictation.privacy'),
    }),
    [t],
  )
  const transcribe = useCallback((audio: Blob) => transcribeAudio(audio, locale), [locale])
  return useMemo(
    () => ({ language: SPEECH_LANGUAGES[locale], labels, transcribe }),
    [locale, labels, transcribe],
  )
}
