'use client'

import { useCallback, useState } from 'react'

import { Button, ButtonVariant, PlusIcon, Show, STACK } from '@design-system'
import { MANAGER_FORM_ITEM, MANAGER_LIST } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { DEFAULT_NAME_MAX } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { TemplateKind, TemplateView } from '@generated/openapi'

import { ManagerRow } from './ManagerRow'
import { NEW_ITEM_ID, type TemplateActions } from './manage.types'
import { TemplateForm, type TemplateFormValues, type TemplateReferences } from './TemplateForm'

export type TemplateManagerProps = {
  kind: TemplateKind
  items: TemplateView[]
  contentMax: number
  references?: TemplateReferences
  nameMax?: number
  actions: TemplateActions
  onSetDefault: (id: string, value: boolean) => void
  busyDefault?: boolean
}

export const TemplateManager = ({
  kind,
  items,
  contentMax,
  references,
  nameMax = DEFAULT_NAME_MAX,
  actions,
  onSetDefault,
  busyDefault = false,
}: TemplateManagerProps) => {
  const { t } = useI18n()
  const [editingId, setEditingId] = useState<string | null>(null)
  const { create, update, remove } = actions
  const busy = create.isPending || update.isPending || remove.isPending || busyDefault

  const startNew = useCallback(() => setEditingId(NEW_ITEM_ID), [])
  const cancel = useCallback(() => setEditingId(null), [])
  const save = useCallback(
    async (values: TemplateFormValues) => {
      if (editingId === NEW_ITEM_ID) await create.run({ kind, ...values })
      else if (editingId) await update.run(editingId, values)
      setEditingId(null)
    },
    [editingId, create, update, kind],
  )
  const toggle = useCallback(
    (id: string) => {
      const item = items.find((candidate) => candidate.id === id)
      if (item) void update.run(id, { enabled: !item.enabled })
    },
    [items, update],
  )
  const toggleDefault = useCallback(
    (id: string) => {
      const item = items.find((candidate) => candidate.id === id)
      if (item) onSetDefault(id, !item.isDefault)
    },
    [items, onSetDefault],
  )
  const initial = items.find((item) => item.id === editingId)

  return (
    <div className={STACK}>
      <p className={TEXT_MUTED}>{t(`manage.${kind}.hint`)}</p>
      <Show when={editingId === NEW_ITEM_ID}>
        <TemplateForm
          idPrefix={`new-${kind}`}
          nameMax={nameMax}
          contentMax={contentMax}
          references={references}
          busy={create.isPending}
          onSubmit={save}
          onCancel={cancel}
        />
      </Show>
      <ul className={MANAGER_LIST}>
        {items.map((item) =>
          item.id === editingId && initial ? (
            <li key={item.id} className={MANAGER_FORM_ITEM}>
              <TemplateForm
                idPrefix={`edit-${item.id}`}
                initial={initial}
                nameMax={nameMax}
                contentMax={contentMax}
                references={references}
                busy={update.isPending}
                onSubmit={save}
                onCancel={cancel}
              />
            </li>
          ) : (
            <ManagerRow
              key={item.id}
              id={item.id}
              title={item.name}
              subtitle={item.content}
              enabled={item.enabled}
              isDefault={item.isDefault}
              busy={busy}
              onEdit={setEditingId}
              onToggle={toggle}
              onToggleDefault={toggleDefault}
              onDelete={remove.run}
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
