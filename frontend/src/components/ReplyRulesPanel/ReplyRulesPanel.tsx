'use client'

import { useCallback } from 'react'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { Show, STACK, Switch, TEXT_MUTED } from '@design-system'
import { MANAGER_LIST, MANAGER_ROW, MANAGER_ROW_TEXT } from '@design-system/styles/manage.styles'

import { useI18n } from '@contexts/I18nContext'
import { useReplyRules } from '@hooks/useReplyRules'

export const ReplyRulesPanel = () => {
  const { t } = useI18n()
  const { rules, isBusy, change, error } = useReplyRules()
  const setRequireData = useCallback(
    (checked: boolean) => change.run({ requireData: checked }),
    [change],
  )
  const setHolding = useCallback(
    (checked: boolean) => change.run({ holdingReply: checked }),
    [change],
  )

  return (
    <section className={STACK}>
      <p className={TEXT_MUTED}>{t('rules.hint')}</p>
      <ul className={MANAGER_LIST}>
        <li className={MANAGER_ROW}>
          <div className={MANAGER_ROW_TEXT}>
            <Switch checked={rules.requireData} disabled={isBusy} onChange={setRequireData}>
              {t('rules.requireData')}
            </Switch>
            <span className={TEXT_MUTED}>{t('rules.requireData.hint')}</span>
          </div>
        </li>
        <Show when={rules.requireData}>
          <li className={MANAGER_ROW}>
            <div className={MANAGER_ROW_TEXT}>
              <Switch checked={rules.holdingReply} disabled={isBusy} onChange={setHolding}>
                {t('rules.holding')}
              </Switch>
              <span className={TEXT_MUTED}>
                {t(rules.holdingReply ? 'rules.holding.on' : 'rules.holding.off')}
              </span>
            </div>
          </li>
        </Show>
      </ul>
      <ErrorNotice error={error ?? change.error} />
    </section>
  )
}
