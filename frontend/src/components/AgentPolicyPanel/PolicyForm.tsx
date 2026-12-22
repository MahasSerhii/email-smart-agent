'use client'

import { useCallback, useState, type ChangeEvent } from 'react'

import {
  Button,
  FormField,
  Input,
  Select,
  STACK,
  Switch,
  Textarea,
  TEXT_MUTED,
} from '@design-system'
import { POLICY_FIELDS, POLICY_GRID } from '@design-system/styles/manage.styles'

import { LOCALE_NAMES, POLICY_MAX_LENGTH, SIGN_OFF_MAX_LENGTH } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { MessageKey } from '@locales'
import type { AgentPolicyView, Locale } from '@generated/openapi'
import { fromLines, toLines } from '@utils/policy-lists'

const AUTO_LANGUAGE = ''

type ListKey = keyof AgentPolicyView['rules']

const LIST_FIELDS: readonly { key: ListKey; label: MessageKey; hint: MessageKey }[] = [
  { key: 'ignoreKeywords', label: 'policy.ignoreKeywords', hint: 'policy.ignoreKeywords.hint' },
  { key: 'ignoreDomains', label: 'policy.ignoreDomains', hint: 'policy.ignoreDomains.hint' },
  { key: 'acceptKeywords', label: 'policy.acceptKeywords', hint: 'policy.acceptKeywords.hint' },
  { key: 'acceptDomains', label: 'policy.acceptDomains', hint: 'policy.acceptDomains.hint' },
] as const

export type PolicyFormProps = {
  initial: AgentPolicyView
  isSaving: boolean
  onSave: (policy: AgentPolicyView) => Promise<void>
}

export const PolicyForm = ({ initial, isSaving, onSave }: PolicyFormProps) => {
  const { t } = useI18n()
  const [prompt, setPrompt] = useState(initial.prompt)
  const [language, setLanguage] = useState<string>(initial.replyLanguage ?? AUTO_LANGUAGE)
  const [signOff, setSignOff] = useState(initial.signOff ?? '')
  const [strictFacts, setStrictFacts] = useState(initial.strictFacts ?? true)
  const [lists, setLists] = useState<Record<ListKey, string>>({
    ignoreKeywords: fromLines(initial.rules.ignoreKeywords),
    ignoreDomains: fromLines(initial.rules.ignoreDomains),
    acceptKeywords: fromLines(initial.rules.acceptKeywords),
    acceptDomains: fromLines(initial.rules.acceptDomains),
  })
  const changePrompt = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => setPrompt(event.target.value),
    [],
  )
  const changeLanguage = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => setLanguage(event.target.value),
    [],
  )
  const changeSignOff = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setSignOff(event.target.value),
    [],
  )
  const changeList = useCallback(
    (key: ListKey) => (event: ChangeEvent<HTMLTextAreaElement>) =>
      setLists((current) => ({ ...current, [key]: event.target.value })),
    [],
  )
  const save = useCallback(
    () =>
      onSave({
        prompt,
        replyLanguage: language === AUTO_LANGUAGE ? null : (language as Locale),
        signOff: signOff.trim(),
        strictFacts,
        rules: {
          ignoreKeywords: toLines(lists.ignoreKeywords),
          ignoreDomains: toLines(lists.ignoreDomains),
          acceptKeywords: toLines(lists.acceptKeywords),
          acceptDomains: toLines(lists.acceptDomains),
        },
      }),
    [onSave, prompt, language, signOff, strictFacts, lists],
  )

  return (
    <div className={STACK}>
      <FormField id="policy-prompt" label={t('policy.prompt')} hint={t('policy.prompt.hint')}>
        <Textarea
          id="policy-prompt"
          value={prompt}
          maxLength={POLICY_MAX_LENGTH}
          rows={6}
          placeholder={t('policy.prompt.placeholder')}
          onChange={changePrompt}
        />
      </FormField>
      <div className={STACK}>
        <Switch checked={strictFacts} onChange={setStrictFacts}>
          {t('policy.strictFacts')}
        </Switch>
        <p className={TEXT_MUTED}>{t('policy.strictFacts.hint')}</p>
      </div>
      <FormField id="policy-sign-off" label={t('policy.signOff')} hint={t('policy.signOff.hint')}>
        <Input
          id="policy-sign-off"
          value={signOff}
          maxLength={SIGN_OFF_MAX_LENGTH}
          placeholder={t('policy.signOff.placeholder')}
          onChange={changeSignOff}
        />
      </FormField>
      <FormField id="policy-language" label={t('policy.language')} hint={t('policy.language.hint')}>
        <Select id="policy-language" value={language} onChange={changeLanguage}>
          <option value={AUTO_LANGUAGE}>{t('policy.language.auto')}</option>
          {Object.entries(LOCALE_NAMES).map(([code, name]) => (
            <option key={code} value={code}>
              {name}
            </option>
          ))}
        </Select>
      </FormField>
      <p className={TEXT_MUTED}>{t('policy.filters.hint')}</p>
      <div className={POLICY_GRID}>
        {LIST_FIELDS.map((field) => (
          <FormField
            key={field.key}
            id={`policy-${field.key}`}
            label={t(field.label)}
            hint={t(field.hint)}
          >
            <Textarea
              id={`policy-${field.key}`}
              className={POLICY_FIELDS}
              value={lists[field.key]}
              rows={4}
              onChange={changeList(field.key)}
            />
          </FormField>
        ))}
      </div>
      <div>
        <Button loading={isSaving} onClick={save}>
          {t('policy.save')}
        </Button>
      </div>
    </div>
  )
}
