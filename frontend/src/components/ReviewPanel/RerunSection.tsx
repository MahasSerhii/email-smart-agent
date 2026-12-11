'use client'

import { useCallback } from 'react'

import { Button, ButtonVariant, Show, STACK, TEXT_MUTED } from '@design-system'
import { SECTION_TITLE } from '@design-system/styles/email.styles'

import { DEFAULT_INSTRUCTION_MAX } from '@constants/app.constants'
import { RunOptionsFields } from '@components/RunOptionsFields/RunOptionsFields'
import { useI18n } from '@contexts/I18nContext'
import type { MetaResponse, TemplateView } from '@generated/openapi'
import { useRunOptions } from '@hooks/useRunOptions'
import type { RunOptions } from '@requests/emails.requests'
import { hasTooManyUrls } from '@utils/url-lines'

export type RerunSectionProps = {
  meta: MetaResponse | null
  tones: TemplateView[]
  instructions: TemplateView[]
  suggested?: string
  onRerun: (options: RunOptions) => Promise<void>
}

export const RerunSection = ({
  meta,
  tones,
  instructions,
  suggested,
  onRerun,
}: RerunSectionProps) => {
  const { t } = useI18n()
  const {
    toneId,
    instruction,
    referenceUrls,
    options,
    setToneId,
    setInstruction,
    setReferenceUrls,
  } = useRunOptions()
  const rerun = useCallback(() => onRerun(options), [onRerun, options])
  return (
    <section className={STACK}>
      <h4 className={SECTION_TITLE}>{t('review.rerunTitle')}</h4>
      <Show when={suggested}>
        {(name) => <p className={TEXT_MUTED}>{t('review.suggested', { tone: name })}</p>}
      </Show>
      <RunOptionsFields
        idPrefix="rerun"
        tones={tones}
        instructions={instructions}
        toneId={toneId}
        instruction={instruction}
        referenceUrls={referenceUrls}
        maxLength={meta?.instructionMaxLength ?? DEFAULT_INSTRUCTION_MAX}
        onToneChange={setToneId}
        onInstructionChange={setInstruction}
        onReferenceUrlsChange={setReferenceUrls}
      />
      <div>
        <Button
          variant={ButtonVariant.Outline}
          disabled={hasTooManyUrls(referenceUrls)}
          onClick={rerun}
        >
          {t('review.rerun')}
        </Button>
      </div>
    </section>
  )
}
