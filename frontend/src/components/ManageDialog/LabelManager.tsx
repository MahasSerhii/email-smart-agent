'use client'

import { useCallback, useState, type ChangeEvent } from 'react'

import {
  Button,
  ButtonVariant,
  FormField,
  Input,
  PlusIcon,
  Select,
  Show,
  STACK,
} from '@design-system'
import { ACTION_ROW } from '@design-system/styles/email.styles'
import { MANAGER_FORM, MANAGER_LIST } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { LabelBadge } from '@components/LabelBadge/LabelBadge'
import { LabelColor } from '@constants/api.enums'
import { DEFAULT_NAME_MAX } from '@constants/app.constants'
import { LABEL_COLOR_NAMES } from '@constants/email.constants'
import { useI18n } from '@contexts/I18nContext'
import type { LabelView } from '@generated/openapi'

import { ManagerRow } from './ManagerRow'
import { NEW_ITEM_ID, type LabelActions } from './manage.types'

const COLORS = Object.values(LabelColor)

export type LabelManagerProps = {
  items: LabelView[]
  nameMax?: number
  actions: LabelActions
}

export const LabelManager = ({ items, nameMax = DEFAULT_NAME_MAX, actions }: LabelManagerProps) => {
  const { t } = useI18n()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [color, setColor] = useState<LabelView['color']>(LabelColor.Blue)
  const { create, update, remove } = actions
  const busy = create.isPending || update.isPending || remove.isPending

  const startNew = useCallback(() => {
    setName('')
    setColor(LabelColor.Blue)
    setEditingId(NEW_ITEM_ID)
  }, [])
  const startEdit = useCallback(
    (id: string) => {
      const item = items.find((candidate) => candidate.id === id)
      if (!item) return
      setName(item.name)
      setColor(item.color)
      setEditingId(id)
    },
    [items],
  )
  const cancel = useCallback(() => setEditingId(null), [])
  const changeName = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setName(event.target.value),
    [],
  )
  const changeColor = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    const next = COLORS.find((value) => value === event.target.value)
    if (next) setColor(next)
  }, [])
  const save = useCallback(async () => {
    if (editingId === NEW_ITEM_ID) await create.run({ name, color })
    else if (editingId) await update.run(editingId, { name, color })
    setEditingId(null)
  }, [editingId, create, update, name, color])

  const form = (
    <div className={MANAGER_FORM}>
      <FormField id="label-name" label={t('manage.name')}>
        <Input id="label-name" value={name} maxLength={nameMax} onChange={changeName} />
      </FormField>
      <FormField id="label-color" label={t('manage.color')}>
        <Select id="label-color" value={color} onChange={changeColor}>
          {COLORS.map((value) => (
            <option key={value} value={value}>
              {t(LABEL_COLOR_NAMES[value])}
            </option>
          ))}
        </Select>
      </FormField>
      <div className={ACTION_ROW}>
        <Button disabled={name.trim() === ''} loading={busy} onClick={save}>
          {t('manage.save')}
        </Button>
        <Button variant={ButtonVariant.Ghost} disabled={busy} onClick={cancel}>
          {t('manage.cancel')}
        </Button>
      </div>
    </div>
  )

  return (
    <div className={STACK}>
      <p className={TEXT_MUTED}>{t('manage.label.hint')}</p>
      <Show when={editingId === NEW_ITEM_ID}>{form}</Show>
      <ul className={MANAGER_LIST}>
        {items.map((item) =>
          item.id === editingId ? (
            <li key={item.id}>{form}</li>
          ) : (
            <ManagerRow
              key={item.id}
              id={item.id}
              title={<LabelBadge label={item} />}
              busy={busy}
              onEdit={startEdit}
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
