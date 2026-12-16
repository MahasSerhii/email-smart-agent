'use client'

import { useCallback } from 'react'

import { Show } from '@design-system'
import { SECTION_TITLE } from '@design-system/styles/email.styles'
import { LABEL_PICKER_ROW } from '@design-system/styles/label.styles'

import { LabelBadge } from '@components/LabelBadge/LabelBadge'
import { useI18n } from '@contexts/I18nContext'
import type { EmailSummary, LabelView } from '@generated/openapi'
import type { useInboxActions } from '@hooks/useInboxActions'

export type EmailLabelsProps = {
  email: EmailSummary
  labels: LabelView[]
  actions: ReturnType<typeof useInboxActions>
}

export const EmailLabels = ({ email, labels, actions }: EmailLabelsProps) => {
  const { t } = useI18n()
  const { flag } = actions
  const toggleLabel = useCallback(
    (labelId: string) => {
      const next = email.labelIds.includes(labelId)
        ? email.labelIds.filter((id) => id !== labelId)
        : [...email.labelIds, labelId]
      return flag.run(email.id, { labelIds: next })
    },
    [flag, email.id, email.labelIds],
  )
  return (
    <Show when={labels.length > 0}>
      <section className="flex flex-col gap-3">
        <h4 className={SECTION_TITLE}>{t('review.labels')}</h4>
        <div className={LABEL_PICKER_ROW}>
          {labels.map((label) => (
            <LabelBadge
              key={label.id}
              label={label}
              selected={email.labelIds.includes(label.id)}
              onClick={toggleLabel}
            />
          ))}
        </div>
      </section>
    </Show>
  )
}
