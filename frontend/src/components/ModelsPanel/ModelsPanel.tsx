'use client'

import { useCallback } from 'react'

import { Button, ButtonVariant, FormField, Show, STACK, TEXT_MUTED } from '@design-system'

import { EmbeddingModelInfo } from '@components/EmbeddingModelInfo/EmbeddingModelInfo'
import { ModelSelect } from '@components/ModelSelect/ModelSelect'
import { useI18n } from '@contexts/I18nContext'
import type { useModels } from '@hooks/useModels'

export type ModelsPanelProps = { state: ReturnType<typeof useModels> }

export const ModelsPanel = ({ state }: ModelsPanelProps) => {
  const { t } = useI18n()
  const { models, refresh, action } = state
  const { run } = action
  const chat = models?.chatModel ?? ''
  const vision = models?.visionModel ?? ''
  const available = models?.available ?? []
  const changeChat = useCallback(
    (value: string) => run({ chatModel: value, visionModel: vision }),
    [run, vision],
  )
  const changeVision = useCallback(
    (value: string) => run({ chatModel: chat, visionModel: value }),
    [run, chat],
  )

  return (
    <section className={STACK}>
      <p className={TEXT_MUTED}>{t('models.hint')}</p>
      <Show when={models !== null && !models.reachable}>
        <p role="alert">{t('models.unreachable')}</p>
      </Show>
      <Show when={models !== null && models.reachable && available.length === 0}>
        <p className={TEXT_MUTED}>{t('models.empty')}</p>
      </Show>
      <FormField id="models-chat" label={t('models.chat')}>
        <ModelSelect
          id="models-chat"
          label={t('models.chat')}
          value={chat}
          available={available}
          disabled={action.isPending || chat === ''}
          onChange={changeChat}
        />
      </FormField>
      <FormField id="models-vision" label={t('models.vision')}>
        <ModelSelect
          id="models-vision"
          label={t('models.vision')}
          value={vision}
          available={available}
          allowEmpty
          disabled={action.isPending || chat === ''}
          onChange={changeVision}
        />
      </FormField>
      <div>
        <Button variant={ButtonVariant.Outline} loading={action.isPending} onClick={refresh}>
          {t('models.refresh')}
        </Button>
      </div>
      <Show when={models !== null}>
        <EmbeddingModelInfo
          model={models?.embeddingModel ?? ''}
          state={models?.embeddingState ?? 'not_set'}
        />
      </Show>
    </section>
  )
}
