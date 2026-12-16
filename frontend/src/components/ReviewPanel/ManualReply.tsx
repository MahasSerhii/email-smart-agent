'use client'

import { useCallback, useState } from 'react'

import {
  BotIcon,
  Button,
  ButtonVariant,
  FormField,
  SendIcon,
  Show,
  STACK,
  TEXT_MUTED,
} from '@design-system'
import { ACTION_ROW, MANUAL_AI_PANEL, SECTION_TITLE } from '@design-system/styles/email.styles'

import { AttachmentPicker } from '@components/AttachmentPicker/AttachmentPicker'
import { FileChips } from '@components/AttachmentPicker/FileChips'
import { DictatedTextarea } from '@components/DictatedTextarea/DictatedTextarea'
import { useI18n } from '@contexts/I18nContext'
import type { MetaResponse, TemplateView } from '@generated/openapi'
import type { RunOptions, ReplyInput } from '@requests/emails.requests'
import { DEFAULT_DRAFT_MAX } from '@constants/app.constants'

import { RerunSection } from './RerunSection'

export type ManualReplyProps = {
  address: string
  subject: string
  meta: MetaResponse | null
  tones: TemplateView[]
  instructions: TemplateView[]
  suggested?: string
  isSending: boolean
  onSend: (input: ReplyInput) => Promise<void>
  onGenerate: (options: RunOptions) => Promise<void>
  onClose: () => void
}

export const ManualReply = ({
  address,
  subject,
  meta,
  tones,
  instructions,
  suggested,
  isSending,
  onSend,
  onGenerate,
  onClose,
}: ManualReplyProps) => {
  const { t } = useI18n()
  const [body, setBody] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [isAiOpen, setIsAiOpen] = useState(false)
  const sendingEnabled = meta?.sendingEnabled ?? false
  const addFiles = useCallback(
    (picked: File[]) => setFiles((current) => [...current, ...picked]),
    [],
  )
  const removeFile = useCallback(
    (index: number) => setFiles((current) => current.filter((_, position) => position !== index)),
    [],
  )
  const toggleAi = useCallback(() => setIsAiOpen((current) => !current), [])
  const send = useCallback(
    () => onSend({ toAddress: address, subject, body, files }),
    [onSend, address, subject, body, files],
  )

  return (
    <section className={STACK}>
      <h4 className={SECTION_TITLE}>{t('reply.manual.title')}</h4>
      <FormField
        id="manual-reply"
        label={t('reply.manual.label', { address })}
        hint={t('reply.manual.hint')}
      >
        <DictatedTextarea
          id="manual-reply"
          value={body}
          maxLength={meta?.draftMaxLength ?? DEFAULT_DRAFT_MAX}
          onValueChange={setBody}
        />
      </FormField>
      <Show when={files.length > 0}>
        <FileChips files={files} disabled={isSending} onRemove={removeFile} />
      </Show>
      <div className={ACTION_ROW}>
        <Button disabled={body.trim() === ''} loading={isSending} onClick={send}>
          <SendIcon className="size-4" />
          {t(sendingEnabled ? 'forward.send' : 'forward.submit')}
        </Button>
        <AttachmentPicker existingCount={files.length} disabled={isSending} onPick={addFiles} />
        <Button variant={ButtonVariant.Outline} aria-expanded={isAiOpen} onClick={toggleAi}>
          <BotIcon className="size-4" />
          {t('reply.manual.generate')}
        </Button>
        <Button variant={ButtonVariant.Ghost} onClick={onClose}>
          {t('reply.close')}
        </Button>
      </div>
      <Show when={isAiOpen}>
        <div className={MANUAL_AI_PANEL}>
          <RerunSection
            meta={meta}
            tones={tones}
            instructions={instructions}
            suggested={suggested}
            onRerun={onGenerate}
          />
        </div>
      </Show>
      <Show when={!sendingEnabled}>
        <p className={TEXT_MUTED}>{t('forward.hint')}</p>
      </Show>
    </section>
  )
}
