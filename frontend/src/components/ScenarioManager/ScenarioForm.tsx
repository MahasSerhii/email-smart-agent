'use client'

import { useCallback, useMemo, useState, type ChangeEvent } from 'react'

import { Button, ButtonVariant, FormField, Input, Select } from '@design-system'
import { ACTION_ROW } from '@design-system/styles/email.styles'
import { MANAGER_FORM } from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { CheckboxGroup } from '@components/CheckboxGroup/CheckboxGroup'
import { EmailCategory, Locale, ScenarioKind, Urgency } from '@constants/api.enums'
import { LOCALE_NAMES, NO_VALUE } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { MailboxView, ScenarioView } from '@generated/openapi'
import type { ScenarioInput } from '@requests/scenarios.requests'
import { toNullable } from '@utils/draft-text'

const KINDS = Object.values(ScenarioKind)
const CATEGORIES = Object.values(EmailCategory)
const URGENCIES = Object.values(Urgency)
const LOCALES = Object.values(Locale)

export type ScenarioFormProps = {
  idPrefix: string
  initial?: ScenarioView
  mailboxes: MailboxView[]
  nameMax: number
  busy: boolean
  onSubmit: (input: ScenarioInput) => Promise<void>
  onCancel: () => void
}

export const ScenarioForm = ({
  idPrefix,
  initial,
  mailboxes,
  nameMax,
  busy,
  onSubmit,
  onCancel,
}: ScenarioFormProps) => {
  const { t } = useI18n()
  const [name, setName] = useState(initial?.name ?? '')
  const [kind, setKind] = useState(initial?.kind ?? ScenarioKind.Fetch)
  const [url, setUrl] = useState(initial?.url ?? '')
  const [authHeader, setAuthHeader] = useState(initial?.authHeader ?? '')
  const [authSecret, setAuthSecret] = useState('')
  const [categories, setCategories] = useState<ScenarioView['categories']>(
    initial?.categories ?? [],
  )
  const [urgencies, setUrgencies] = useState<ScenarioView['urgencies']>(initial?.urgencies ?? [])
  const [languages, setLanguages] = useState<string[]>(initial?.languages ?? [])
  const [mailboxId, setMailboxId] = useState(initial?.mailboxId ?? NO_VALUE)
  const [keyword, setKeyword] = useState(initial?.keyword ?? '')

  const text = useCallback(
    (setter: (value: string) => void) => (event: ChangeEvent<HTMLInputElement>) =>
      setter(event.target.value),
    [],
  )
  const changeKind = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    const next = KINDS.find((value) => value === event.target.value)
    if (next) setKind(next)
  }, [])
  const changeMailbox = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => setMailboxId(event.target.value),
    [],
  )
  const categoryOptions = useMemo(
    () => CATEGORIES.map((value) => ({ value, label: t(`category.${value}`) })),
    [t],
  )
  const urgencyOptions = useMemo(
    () => URGENCIES.map((value) => ({ value, label: t(`urgency.${value}`) })),
    [t],
  )
  const languageOptions = useMemo(
    () => LOCALES.map((value) => ({ value: value as string, label: LOCALE_NAMES[value] })),
    [],
  )
  const submit = useCallback(
    () =>
      onSubmit({
        name,
        kind,
        enabled: initial?.enabled ?? true,
        url: url.trim(),
        authHeader: toNullable(authHeader.trim()),
        authSecret: toNullable(authSecret),
        categories,
        urgencies,
        languages,
        mailboxId: toNullable(mailboxId),
        keyword,
      }),
    [
      onSubmit,
      name,
      kind,
      initial,
      url,
      authHeader,
      authSecret,
      categories,
      urgencies,
      languages,
      mailboxId,
      keyword,
    ],
  )

  return (
    <div className={MANAGER_FORM}>
      <FormField id={`${idPrefix}-name`} label={t('manage.name')}>
        <Input id={`${idPrefix}-name`} value={name} maxLength={nameMax} onChange={text(setName)} />
      </FormField>
      <FormField id={`${idPrefix}-kind`} label={t('scenario.kind')}>
        <Select id={`${idPrefix}-kind`} value={kind} onChange={changeKind}>
          {KINDS.map((value) => (
            <option key={value} value={value}>
              {t(`scenario.kind.${value}`)}
            </option>
          ))}
        </Select>
      </FormField>
      <p className={TEXT_MUTED}>{t(`scenario.kindHelp.${kind}`)}</p>
      <FormField id={`${idPrefix}-url`} label={t('scenario.url')}>
        <Input
          id={`${idPrefix}-url`}
          type="url"
          placeholder="https://api.example.com/orders?q={subject}"
          value={url}
          onChange={text(setUrl)}
        />
      </FormField>
      <FormField id={`${idPrefix}-header`} label={t('scenario.authHeader')}>
        <Input
          id={`${idPrefix}-header`}
          placeholder="Authorization"
          value={authHeader}
          onChange={text(setAuthHeader)}
        />
      </FormField>
      <FormField id={`${idPrefix}-secret`} label={t('scenario.authSecret')}>
        <Input
          id={`${idPrefix}-secret`}
          type="password"
          autoComplete="new-password"
          placeholder={initial?.hasSecret ? t('scenario.secretKept') : ''}
          value={authSecret}
          onChange={text(setAuthSecret)}
        />
      </FormField>
      <p className={TEXT_MUTED}>{t('scenario.conditionsHelp')}</p>
      <CheckboxGroup
        legend={t('scenario.categories')}
        options={categoryOptions}
        selected={categories}
        onChange={setCategories}
      />
      <CheckboxGroup
        legend={t('scenario.urgencies')}
        options={urgencyOptions}
        selected={urgencies}
        onChange={setUrgencies}
      />
      <CheckboxGroup
        legend={t('scenario.languages')}
        options={languageOptions}
        selected={languages}
        onChange={setLanguages}
      />
      <FormField id={`${idPrefix}-mailbox`} label={t('scenario.mailbox')}>
        <Select id={`${idPrefix}-mailbox`} value={mailboxId} onChange={changeMailbox}>
          <option value={NO_VALUE}>{t('scenario.anyMailbox')}</option>
          {mailboxes.map((box) => (
            <option key={box.id} value={box.id}>
              {box.name}
            </option>
          ))}
        </Select>
      </FormField>
      <FormField id={`${idPrefix}-keyword`} label={t('scenario.keyword')}>
        <Input id={`${idPrefix}-keyword`} value={keyword} onChange={text(setKeyword)} />
      </FormField>
      <div className={ACTION_ROW}>
        <Button disabled={name.trim() === '' || url.trim() === ''} loading={busy} onClick={submit}>
          {t('manage.save')}
        </Button>
        <Button variant={ButtonVariant.Ghost} disabled={busy} onClick={onCancel}>
          {t('manage.cancel')}
        </Button>
      </div>
    </div>
  )
}
