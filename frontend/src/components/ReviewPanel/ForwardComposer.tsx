'use client'

import { useCallback, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'

import { Button, ButtonVariant, FormField, Input, SendIcon, STACK, Textarea } from '@design-system'
import { ACTION_ROW, SECTION_TITLE, SIDE_PANEL } from '@design-system/styles/email.styles'

import { useI18n } from '@contexts/I18nContext'
import type { EmailDetailHead } from '@generated/openapi'
import type { ForwardInput } from '@requests/emails.requests'
import { isValidAddress } from '@utils/email-address'
import { buildForwardDraft } from '@utils/email-forward'

export type ForwardComposerProps = {
  email: EmailDetailHead
  isPending: boolean
  sendingEnabled: boolean
  onSend: (input: ForwardInput) => Promise<void>
  onClose: () => void
}

export const ForwardComposer = ({
  email,
  isPending,
  sendingEnabled,
  onSend,
  onClose,
}: ForwardComposerProps) => {
  const { t, locale } = useI18n()
  const draft = useMemo(() => buildForwardDraft(email, locale), [email, locale])
  const [toAddress, setToAddress] = useState('')
  const [subject, setSubject] = useState(draft.subject)
  const [body, setBody] = useState(draft.body)
  const canSend = isValidAddress(toAddress) && subject.trim() !== '' && body.trim() !== ''

  const changeAddress = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setToAddress(event.target.value),
    [],
  )
  const changeSubject = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setSubject(event.target.value),
    [],
  )
  const changeBody = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => setBody(event.target.value),
    [],
  )
  const submit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault()
      if (!canSend) return
      await onSend({ toAddress: toAddress.trim(), subject: subject.trim(), body })
    },
    [canSend, onSend, toAddress, subject, body],
  )

  return (
    <form className={`${SIDE_PANEL} ${STACK}`} onSubmit={submit}>
      <h4 className={SECTION_TITLE}>{t('forward.title')}</h4>
      <FormField
        id="forward-to"
        label={t('forward.to')}
        hint={t(sendingEnabled ? 'forward.hintSend' : 'forward.hint')}
      >
        <Input
          id="forward-to"
          type="email"
          autoComplete="off"
          value={toAddress}
          onChange={changeAddress}
        />
      </FormField>
      <FormField id="forward-subject" label={t('forward.subject')}>
        <Input id="forward-subject" value={subject} onChange={changeSubject} />
      </FormField>
      <FormField id="forward-body" label={t('forward.body')}>
        <Textarea id="forward-body" rows={10} value={body} onChange={changeBody} />
      </FormField>
      <div className={ACTION_ROW}>
        <Button type="submit" disabled={!canSend} loading={isPending}>
          <SendIcon className="size-4" />
          {t(sendingEnabled ? 'forward.send' : 'forward.submit')}
        </Button>
        <Button variant={ButtonVariant.Ghost} disabled={isPending} onClick={onClose}>
          {t('forward.discard')}
        </Button>
      </div>
    </form>
  )
}
