'use client'

import { useCallback, useState } from 'react'

import { Button, ButtonVariant, PlusIcon, Show, STACK } from '@design-system'
import { MANAGER_LIST } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { ScenarioKind } from '@constants/api.enums'
import { DEFAULT_NAME_MAX } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { MailboxView, ScenarioView } from '@generated/openapi'
import type { ScenarioInput } from '@requests/scenarios.requests'
import { ManagerRow } from '@components/ManageDialog/ManagerRow'
import { NEW_ITEM_ID, type ScenarioActions } from '@components/ManageDialog/manage.types'

import { ScenarioForm } from './ScenarioForm'
import { ScenarioTest } from './ScenarioTest'
import { toScenarioInput } from './scenario-input'

export type ScenarioManagerProps = {
  items: ScenarioView[]
  mailboxes: MailboxView[]
  nameMax?: number
  actions: ScenarioActions
}

export const ScenarioManager = ({
  items,
  mailboxes,
  nameMax = DEFAULT_NAME_MAX,
  actions,
}: ScenarioManagerProps) => {
  const { t } = useI18n()
  const [editingId, setEditingId] = useState<string | null>(null)
  const { create, update, remove } = actions
  const busy = create.isPending || update.isPending || remove.isPending

  const startNew = useCallback(() => setEditingId(NEW_ITEM_ID), [])
  const cancel = useCallback(() => setEditingId(null), [])
  const save = useCallback(
    async (input: ScenarioInput) => {
      if (editingId === NEW_ITEM_ID) await create.run(input)
      else if (editingId) await update.run(editingId, input)
      setEditingId(null)
    },
    [editingId, create, update],
  )
  const toggle = useCallback(
    (id: string) => {
      const item = items.find((candidate) => candidate.id === id)
      if (item) void update.run(id, { ...toScenarioInput(item), enabled: !item.enabled })
    },
    [items, update],
  )
  const initial = items.find((item) => item.id === editingId)
  const formProps = { mailboxes, nameMax, onCancel: cancel, onSubmit: save }

  return (
    <div className={STACK}>
      <p className={TEXT_MUTED}>{t('manage.scenario.hint')}</p>
      <Show when={editingId === NEW_ITEM_ID}>
        <ScenarioForm idPrefix="new-scenario" busy={create.isPending} {...formProps} />
      </Show>
      <ul className={MANAGER_LIST}>
        {items.map((item) =>
          item.id === editingId && initial ? (
            <li key={item.id}>
              <ScenarioForm
                idPrefix={`edit-${item.id}`}
                initial={initial}
                busy={update.isPending}
                {...formProps}
              />
            </li>
          ) : (
            <ManagerRow
              key={item.id}
              id={item.id}
              title={item.name}
              subtitle={`${t(`scenario.kind.${item.kind}`)} · ${item.url}`}
              enabled={item.enabled}
              busy={busy}
              onEdit={setEditingId}
              onToggle={toggle}
              onDelete={remove.run}
              footer={
                <Show when={item.kind === ScenarioKind.Fetch}>
                  <ScenarioTest scenarioId={item.id} />
                </Show>
              }
            />
          ),
        )}
      </ul>
      <div>
        <Button variant={ButtonVariant.Outline} disabled={busy} onClick={startNew}>
          <PlusIcon className="size-4" />
          {t('manage.add')}
        </Button>
      </div>
    </div>
  )
}
