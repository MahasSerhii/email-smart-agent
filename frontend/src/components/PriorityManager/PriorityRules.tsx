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
import { PriorityRuleKind } from '@constants/api.enums'
import { DEFAULT_NAME_MAX } from '@constants/app.constants'
import { PRIORITY_KIND_LABELS } from '@constants/email.constants'
import { useI18n } from '@contexts/I18nContext'
import type { PriorityRuleView } from '@generated/openapi'
import { formatPoints, parseKeywords, parseScore } from '@utils/priority'

import type { RuleActions } from './priority.types'

const KINDS = Object.values(PriorityRuleKind)

export type PriorityRulesProps = {
  items: PriorityRuleView[]
  nameMax?: number
  actions: RuleActions
}

export const PriorityRules = ({
  items,
  nameMax = DEFAULT_NAME_MAX,
  actions,
}: PriorityRulesProps) => {
  const { t } = useI18n()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [kind, setKind] = useState<PriorityRuleKind>(PriorityRuleKind.Keywords)
  const [name, setName] = useState('')
  const [scoreText, setScoreText] = useState('10')
  const [words, setWords] = useState('')
  const { create, update, remove } = actions
  const busy = create.isPending || update.isPending || remove.isPending
  const score = parseScore(scoreText)

  const startNew = useCallback(() => {
    setKind(PriorityRuleKind.Keywords)
    setName('')
    setScoreText('10')
    setWords('')
    setEditingId(NEW_ITEM_ID)
  }, [])
  const startEdit = useCallback(
    (id: string) => {
      const item = items.find((candidate) => candidate.id === id)
      if (!item) return
      setKind(KINDS.find((value) => value === item.kind) ?? PriorityRuleKind.Keywords)
      setName(item.name)
      setScoreText(String(item.score))
      setWords(item.keywords.join(', '))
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
    (event: ChangeEvent<HTMLInputElement>) => setScoreText(event.target.value),
    [],
  )
  const changeWords = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setWords(event.target.value),
    [],
  )
  const changeKind = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    const next = KINDS.find((value) => value === event.target.value)
    if (next) setKind(next)
  }, [])
  const toggle = useCallback(
    (id: string) => {
      const item = items.find((candidate) => candidate.id === id)
      if (item) void update.run(id, { enabled: !item.enabled })
    },
    [items, update],
  )
  const save = useCallback(async () => {
    if (score === null) return
    const keywords = kind === PriorityRuleKind.Keywords ? parseKeywords(words) : []
    if (editingId === NEW_ITEM_ID) {
      await create.run({ kind, name, score, keywords, enabled: true })
    } else if (editingId) {
      await update.run(editingId, { kind, name, score, keywords })
    }
    setEditingId(null)
  }, [editingId, create, update, kind, name, score, words])

  const form = (
    <div className={MANAGER_FORM}>
      <FormField id="rule-name" label={t('manage.name')}>
        <Input id="rule-name" value={name} maxLength={nameMax} onChange={changeName} />
      </FormField>
      <FormField id="rule-kind" label={t('priority.rule.kind')}>
        <Select id="rule-kind" value={kind} onChange={changeKind}>
          {KINDS.map((value) => (
            <option key={value} value={value}>
              {t(PRIORITY_KIND_LABELS[value])}
            </option>
          ))}
        </Select>
      </FormField>
      <Show when={kind === PriorityRuleKind.Keywords}>
        <FormField id="rule-words" label={t('priority.rule.keywords')}>
          <Input id="rule-words" value={words} onChange={changeWords} />
        </FormField>
      </Show>
      <FormField id="rule-score" label={t('priority.rule.score')}>
        <Input id="rule-score" inputMode="numeric" value={scoreText} onChange={changeScore} />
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
      <h4 className={SECTION_TITLE}>{t('priority.rules')}</h4>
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
              title={`${item.name} (${formatPoints(item.score)})`}
              subtitle={[t(PRIORITY_KIND_LABELS[item.kind]), item.keywords.join(', ')]
                .filter(Boolean)
                .join(' · ')}
              enabled={item.enabled}
              busy={busy}
              onEdit={startEdit}
              onToggle={toggle}
              onDelete={remove.run}
            />
          ),
        )}
      </ul>
      <div>
        <Button variant={ButtonVariant.Outline} disabled={busy} onClick={startNew}>
          <PlusIcon className="size-4" />
          {t('priority.rule.add')}
        </Button>
      </div>
    </section>
  )
}
