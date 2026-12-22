'use client'

import { useCallback, useRef, type ChangeEvent } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  Input,
  Show,
  STACK,
  Textarea,
  TEXT_MUTED,
} from '@design-system'
import { SOURCE_TEXT_AREA, TOOLBAR } from '@design-system/styles/manage.styles'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { SOURCE_NAME_MAX_LENGTH, SOURCE_TEXT_MAX_LENGTH } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import { useSourceEditor } from '@hooks/useSourceEditor'

import { SourceTextSearch } from './SourceTextSearch'

export type SourceEditorProps = {
  id: string
  isImage: boolean
  onSaved: () => Promise<void>
  onClose: () => void
}

export const SourceEditor = ({ id, isImage, onSaved, onClose }: SourceEditorProps) => {
  const { t } = useI18n()
  const editor = useSourceEditor(id, onSaved)
  const { setName, setText, save } = editor
  const textBox = useRef<HTMLTextAreaElement>(null)
  const changeName = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setName(event.target.value),
    [setName],
  )
  const changeText = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => setText(event.target.value),
    [setText],
  )

  return (
    <div className={STACK}>
      <p className={TEXT_MUTED}>
        {t(isImage ? 'sources.editor.imageHint' : 'sources.editor.hint')}
      </p>
      <Show
        when={editor.isLoaded}
        fallback={<p className={TEXT_MUTED}>{t('sources.editor.loading')}</p>}
      >
        <Input
          value={editor.name}
          maxLength={SOURCE_NAME_MAX_LENGTH}
          aria-label={t('sources.editor.name')}
          onChange={changeName}
        />
        <SourceTextSearch text={editor.text} target={textBox} />
        <Textarea
          ref={textBox}
          value={editor.text}
          maxLength={SOURCE_TEXT_MAX_LENGTH}
          rows={12}
          className={SOURCE_TEXT_AREA}
          aria-label={t('sources.editor.text')}
          onChange={changeText}
        />
        <div className={TOOLBAR}>
          <Button
            size={ButtonSize.Sm}
            loading={save.isPending}
            disabled={!editor.isDirty || !editor.isValid}
            onClick={save.run}
          >
            {t('sources.editor.save')}
          </Button>
          <Button
            variant={ButtonVariant.Outline}
            size={ButtonSize.Sm}
            disabled={!editor.isDirty || save.isPending}
            onClick={editor.reset}
          >
            {t('sources.editor.reset')}
          </Button>
          <Button variant={ButtonVariant.Ghost} size={ButtonSize.Sm} onClick={onClose}>
            {t('sources.editor.close')}
          </Button>
          <span className={TEXT_MUTED}>
            {t('sources.editor.count', {
              count: editor.text.length,
              max: SOURCE_TEXT_MAX_LENGTH,
            })}
          </span>
        </div>
      </Show>
      <ErrorNotice error={editor.error} />
    </div>
  )
}
