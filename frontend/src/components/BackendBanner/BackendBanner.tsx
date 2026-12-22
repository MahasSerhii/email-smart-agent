'use client'

import {
  Alert,
  AlertVariant,
  Button,
  ButtonSize,
  ButtonVariant,
  ROW_BETWEEN_WRAP,
  Show,
} from '@design-system'

import { useI18n } from '@contexts/I18nContext'
import type { useBackendHealth } from '@hooks/useBackendHealth'

export type BackendBannerProps = { backend: ReturnType<typeof useBackendHealth> }

export const BackendBanner = ({ backend }: BackendBannerProps) => {
  const { t } = useI18n()
  return (
    <Show when={!backend.isReachable}>
      <Alert variant={AlertVariant.Danger}>
        <div className={ROW_BETWEEN_WRAP}>
          <span>{t('backend.down')}</span>
          <Button
            size={ButtonSize.Sm}
            variant={ButtonVariant.Outline}
            loading={backend.isChecking}
            onClick={backend.check}
          >
            {t('backend.retry')}
          </Button>
        </div>
      </Alert>
    </Show>
  )
}
