'use client'

import { useCallback, useState, type ChangeEvent } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  CheckIcon,
  ForwardIcon,
  LanguagesIcon,
  ReplyIcon,
  Select,
  Show,
  ShareIcon,
  Switch,
  TrashIcon,
} from '@design-system'
import { INLINE_SELECT } from '@design-system/styles/manage.styles'
import { MESSAGE_TOOLBAR, TRANSLATE_SELECT } from '@design-system/styles/email.styles'

import { LOCALE_NAMES } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { EmailDetailHead, Locale } from '@generated/openapi'
import { useCopyText } from '@hooks/useCopyText'
import { buildShareText } from '@utils/email-share'

export type MessageToolbarProps = {
  email: EmailDetailHead
  canReveal: boolean
  isRevealed: boolean
  isTrashed: boolean
  isReplyOpen: boolean
  isForwardOpen: boolean
  isTranslating: boolean
  onReply: () => void
  onForward: () => void
  onTranslate: (language: Locale) => void
  onToggleReveal: () => void
  onDelete: () => void
}

export const MessageToolbar = ({
  email,
  canReveal,
  isRevealed,
  isTrashed,
  isReplyOpen,
  isForwardOpen,
  isTranslating,
  onReply,
  onForward,
  onTranslate,
  onToggleReveal,
  onDelete,
}: MessageToolbarProps) => {
  const { t, locale } = useI18n()
  const { copied, copy } = useCopyText()
  const share = useCallback(() => copy(buildShareText(email, locale)), [copy, email, locale])
  const [language, setLanguage] = useState<Locale>(locale)
  const changeLanguage = useCallback(
    (event: ChangeEvent<HTMLSelectElement>) => setLanguage(event.target.value as Locale),
    [],
  )
  const translate = useCallback(() => onTranslate(language), [onTranslate, language])
  const shareLabel = copied ? t('message.copied') : t('message.share')

  return (
    <div className={MESSAGE_TOOLBAR}>
      <Show when={!isReplyOpen}>
        <Button variant={ButtonVariant.Outline} size={ButtonSize.Sm} onClick={onReply}>
          <ReplyIcon className="size-4" />
          {t('message.reply')}
        </Button>
      </Show>
      <Show when={!isForwardOpen}>
        <Button variant={ButtonVariant.Outline} size={ButtonSize.Sm} onClick={onForward}>
          <ForwardIcon className="size-4" />
          {t('message.forward')}
        </Button>
      </Show>
      <Button
        variant={ButtonVariant.Ghost}
        size={ButtonSize.IconRound}
        aria-label={shareLabel}
        title={shareLabel}
        onClick={share}
      >
        <Show when={copied} fallback={<ShareIcon className="size-4" />}>
          <CheckIcon className="size-4" />
        </Show>
      </Button>
      <Button
        variant={ButtonVariant.Ghost}
        size={ButtonSize.IconRound}
        aria-label={t('message.translate')}
        title={t('message.translate')}
        loading={isTranslating}
        onClick={translate}
      >
        <LanguagesIcon className="size-4" />
      </Button>
      <Select
        value={language}
        aria-label={t('message.translateTo')}
        wrapperClassName={INLINE_SELECT}
        className={TRANSLATE_SELECT}
        onChange={changeLanguage}
      >
        {Object.entries(LOCALE_NAMES).map(([code, name]) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </Select>
      <Show when={canReveal}>
        <Switch checked={isRevealed} title={t('message.viewOriginal')} onChange={onToggleReveal}>
          {t('message.viewOriginal')}
        </Switch>
      </Show>
      <Show when={!isTrashed}>
        <Button
          variant={ButtonVariant.Ghost}
          size={ButtonSize.IconRound}
          aria-label={t('review.trash')}
          title={t('review.trash')}
          onClick={onDelete}
        >
          <TrashIcon className="size-4" />
        </Button>
      </Show>
    </div>
  )
}
