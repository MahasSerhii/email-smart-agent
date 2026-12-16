'use client'

import { useCallback } from 'react'

import { Badge, STACK, Switch, TEXT_MUTED } from '@design-system'
import {
  MANAGER_LIST,
  MANAGER_ROW,
  MANAGER_ROW_ACTIONS,
  MANAGER_ROW_TEXT,
} from '@design-system/styles/manage.styles'
import { SECTION_TITLE } from '@design-system/styles/email.styles'

import type { BadgeKey } from '@constants/api.enums'
import { BADGE_CATALOG } from '@constants/badge.constants'
import { useI18n } from '@contexts/I18nContext'
import type { useBadgeSettings } from '@hooks/useBadgeSettings'

export type BadgesPanelProps = { state: ReturnType<typeof useBadgeSettings> }

export const BadgesPanel = ({ state }: BadgesPanelProps) => {
  const { t } = useI18n()
  const { hidden, isBusy, setVisible } = state
  const change = useCallback(
    (key: BadgeKey) => (visible: boolean) => setVisible.run(key, visible),
    [setVisible],
  )

  return (
    <section className={STACK}>
      <p className={TEXT_MUTED}>{t('badges.hint')}</p>
      {BADGE_CATALOG.map((group) => (
        <div key={group.title} className={STACK}>
          <h4 className={SECTION_TITLE}>{t(group.title)}</h4>
          <ul className={MANAGER_LIST}>
            {group.items.map((item) => (
              <li key={item.key} className={MANAGER_ROW}>
                <div className={MANAGER_ROW_TEXT}>
                  <span>
                    <Badge variant={item.variant}>{t(item.label)}</Badge>
                  </span>
                  <span className={TEXT_MUTED}>{t(item.hint)}</span>
                </div>
                <div className={MANAGER_ROW_ACTIONS}>
                  <Switch
                    checked={!hidden.has(item.key)}
                    disabled={isBusy}
                    onChange={change(item.key)}
                  >
                    {t('badges.showInList')}
                  </Switch>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>
  )
}
