'use client'

import { Badge, Button, ButtonVariant, Show, STACK } from '@design-system'
import { CODE_BLOCK } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { useI18n } from '@contexts/I18nContext'
import { useScenarioTest } from '@hooks/useScenarioTest'

export type ScenarioTestProps = { scenarioId: string }

export const ScenarioTest = ({ scenarioId }: ScenarioTestProps) => {
  const { t } = useI18n()
  const { action, result } = useScenarioTest(scenarioId)
  return (
    <div className={`${STACK} pb-3`}>
      <ErrorNotice error={action.error} />
      <div>
        <Button variant={ButtonVariant.Outline} loading={action.isPending} onClick={action.run}>
          {t('scenario.test')}
        </Button>
      </div>
      <Show when={result}>
        {(value) => (
          <div className={STACK}>
            <Badge>{value.ok ? t('scenario.testOk') : t('scenario.testFailed')}</Badge>
            <Show when={value.status}>
              {(code) => <span className={TEXT_MUTED}>{t('scenario.status', { code })}</span>}
            </Show>
            <pre className={CODE_BLOCK}>{value.result}</pre>
          </div>
        )}
      </Show>
    </div>
  )
}
