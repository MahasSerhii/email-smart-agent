'use client'

import { useCallback, useMemo, useState, type ChangeEvent } from 'react'

import { Button, Input, Modal, ModalSize, Show, STACK, TEXT_BODY, TEXT_MUTED } from '@design-system'
import {
  GUIDE_FOOTER,
  GUIDE_STEP,
  GUIDE_STEP_BODY,
  GUIDE_STEP_NUMBER,
  GUIDE_STEP_TITLE,
} from '@design-system/styles/guide.styles'

import { useI18n } from '@contexts/I18nContext'
import { GUIDE_STEPS } from '@app-types/guide.types'

import { GmailGuide } from './GmailGuide'

export type GuideDialogProps = {
  open: boolean
  onClose: () => void
}

export const GuideDialog = ({ open, onClose }: GuideDialogProps) => {
  const { t } = useI18n()
  const [query, setQuery] = useState('')
  const changeQuery = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setQuery(event.target.value),
    [],
  )
  const needle = query.trim().toLowerCase()
  const steps = useMemo(
    () =>
      GUIDE_STEPS.map((step, index) => ({ step, number: index + 1 })).filter(
        ({ step }) => !needle || `${t(step.title)} ${t(step.body)}`.toLowerCase().includes(needle),
      ),
    [needle, t],
  )
  const showsGmail = !needle || `${t('guide.gmail.title')} gmail`.toLowerCase().includes(needle)
  return (
    <Modal
      open={open}
      title={t('guide.title')}
      closeLabel={t('guide.close')}
      size={ModalSize.Lg}
      onClose={onClose}
    >
      <div className={STACK}>
        <p className={TEXT_BODY}>{t('guide.intro')}</p>
        <Input
          type="search"
          value={query}
          maxLength={100}
          aria-label={t('guide.search')}
          placeholder={t('guide.search')}
          onChange={changeQuery}
        />
        <Show when={steps.length === 0 && !showsGmail}>
          <p className={TEXT_MUTED}>{t('guide.search.empty')}</p>
        </Show>
        <ol className={STACK}>
          {steps.map(({ step, number }) => (
            <li key={step.title} className={GUIDE_STEP}>
              <span className={GUIDE_STEP_NUMBER} aria-hidden="true">
                {number}
              </span>
              <div>
                <h3 className={GUIDE_STEP_TITLE}>{t(step.title)}</h3>
                <p className={GUIDE_STEP_BODY}>{t(step.body)}</p>
              </div>
            </li>
          ))}
        </ol>
        <Show when={showsGmail}>
          <GmailGuide />
        </Show>
        <div className={GUIDE_FOOTER}>
          <Button onClick={onClose}>{t('guide.start')}</Button>
        </div>
      </div>
    </Modal>
  )
}
