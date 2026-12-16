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
import { ACTION_ROW, SECTION_TITLE } from '@design-system/styles/email.styles'
import { MANAGER_FORM, MANAGER_FORM_ITEM, MANAGER_LIST } from '@design-system/styles/manage.styles'

import { ManagerRow } from '@components/ManageDialog/ManagerRow'
import { NEW_ITEM_ID } from '@components/ManageDialog/manage.types'
import { PriorityBadge } from '@components/PriorityBadge/PriorityBadge'
import { LabelColor } from '@constants/api.enums'
import { DEFAULT_NAME_MAX } from '@constants/app.constants'
import { LABEL_COLOR_NAMES } from '@constants/email.constants'
import { useI18n } from '@contexts/I18nContext'
import type { PriorityLevelView } from '@generated/openapi'
import { parseScore } from '@utils/priority'

import type { LevelActions } from './priority.types'

const COLORS = Object.values(LabelColor)

export type PriorityLevelsProps = {
  items: PriorityLevelView[]
  nameMax?: number
  actions: LevelActions
}

export const PriorityLevels = ({
  items,
  nameMax = DEFAULT_NAME_MAX,
  actions,
}: PriorityLevelsProps) => {
  const { t } = useI18n()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [color, setColor] = useState<PriorityLevelView['color']>(LabelColor.Blue)
  const [minScore, setMinScore] = useState('0')
  const { create, update, remove } = actions
  const busy = create.isPending || update.isPending || remove.isPending
  const score = parseScore(minScore)

  const startNew = useCallback(() => {
    setName('')
    setColor(LabelColor.Blue)
    setMinScore('0')
    setEditingId(NEW_ITEM_ID)
  }, [])
  const startEdit = useCallback(
    (id: string) => {
      const item = items.find((candidate) => candidate.id === id)
      if (!item) return
      setName(item.name)
      setColor(item.color)
      setMinScore(String(item.minScore))
      setEditingId(id)
    },
    [items],
  )
  const cancel = useCallback(() => setEditingId(null), [])
  const changeName = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setName(event.target.value),
    [],
  )
  const changeScore = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setMinScore(event.target.value),
    [],
  )
  const changeColor = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    const next = COLORS.find((value) => value === event.target.value)
    if (next) setColor(next)
  }, [])
  const save = useCallback(async () => {
    if (score === null) return
    const input = { name, color, minScore: score }
    if (editingId === NEW_ITEM_ID) await create.run(input)
    else if (editingId) await update.run(editingId, input)
    setEditingId(null)
  }, [editingId, create, update, name, color, score])

  const form = (
    <div className={MANAGER_FORM}>
      <FormField id="level-name" label={t('manage.name')}>
        <Input id="level-name" value={name} maxLength={nameMax} onChange={changeName} />
      </FormField>
      <FormField id="level-color" label={t('manage.color')}>
        <Select id="level-color" value={color} onChange={changeColor}>
          {COLORS.map((value) => (
            <option key={value} value={value}>
              {t(LABEL_COLOR_NAMES[value])}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField id="level-min" label={t('priority.level.minScore')}>
        <Input id="level-min" inputMode="numeric" value={minScore} onChange={changeScore} />
      </FormField>
      <div className={ACTION_ROW}>
        <Button disabled={name.trim() === '' || score === null} loading={busy} onClick={save}>
          {t('manage.save')}
        </Button>
        <Button variant={ButtonVariant.Ghost} disabled={busy} onClick={cancel}>
          {t('manage.cancel')}
        </Button>
      </div>
    </div>
  )

  return (
    <section className={STACK}>
      <h4 className={SECTION_TITLE}>{t('priority.levels')}</h4>
      <Show when={editingId === NEW_ITEM_ID}>{form}</Show>
      <ul className={MANAGER_LIST}>
        {items.map((item) =>
          item.id === editingId ? (
            <li key={item.id} className={MANAGER_FORM_ITEM}>
              {form}
            </li>
          ) : (
            <ManagerRow
              key={item.id}
              id={item.id}
              title={<PriorityBadge level={item} />}
              itemName={item.name}
              subtitle={t('priority.level.from', { score: item.minScore })}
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
          {t('priority.level.add')}
        </Button>
      </div>
    </section>
  )
}
