'use client'

import {
  Badge,
  BadgeVariant,
  EMPTY_STATE_STEPS,
  SECTION_TITLE,
  STACK,
  TEXT_MUTED,
} from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import type { EmbeddingState } from '@generated/openapi'

export type EmbeddingModelInfoProps = { model: string; state: EmbeddingState }

const VARIANTS: Record<EmbeddingState, BadgeVariant> = {
  not_set: BadgeVariant.Neutral,
  ready: BadgeVariant.Success,
  not_installed: BadgeVariant.Warning,
  unreachable: BadgeVariant.Danger,
}

const STATE_KEYS = {
  not_set: 'models.embedding.state.notSet',
  ready: 'models.embedding.state.ready',
  not_installed: 'models.embedding.state.notInstalled',
  unreachable: 'models.embedding.state.unreachable',
} as const

const INSTALL_STEPS = [
  'models.embedding.install.pull',
  'models.embedding.install.env',
  'models.embedding.install.restart',
  'models.embedding.install.eval',
] as const

export const EmbeddingModelInfo = ({ model, state }: EmbeddingModelInfoProps) => {
  const { t } = useI18n()
  return (
    <section className={STACK} aria-label={t('models.embedding.title')}>
      <h4 className={SECTION_TITLE}>{t('models.embedding.title')}</h4>
      <p className={TEXT_MUTED}>{t('models.embedding.why')}</p>
      <p>
        <span>{t('models.embedding.connected')}: </span>
        <strong>{model === '' ? t('models.embedding.none') : model}</strong>{' '}
        <Badge variant={VARIANTS[state]}>{t(STATE_KEYS[state])}</Badge>
      </p>
      <p className={TEXT_MUTED}>{t('models.embedding.install.title')}</p>
      <ol className={EMPTY_STATE_STEPS}>
        {INSTALL_STEPS.map((key) => (
          <li key={key}>{t(key)}</li>
        ))}
      </ol>
      <p className={TEXT_MUTED}>{t('models.embedding.where')}</p>
    </section>
  )
}
