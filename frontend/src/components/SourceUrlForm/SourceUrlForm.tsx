'use client'

import { useCallback, useState, type ChangeEvent, type FormEvent } from 'react'

import { Button, ButtonSize, Input, Show, Spinner, TEXT_MUTED } from '@design-system'
import { INDEXING_NOTICE, URL_FORM } from '@design-system/styles/manage.styles'

import { SOURCE_URL_MAX_LENGTH } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import { isHttpUrl, withScheme } from '@utils/url-lines'

export type SourceUrlFormProps = {
  pending: boolean
  disabled: boolean
  onIndex: (url: string, onDone: () => void) => Promise<void>
}

export const SourceUrlForm = ({ pending, disabled, onIndex }: SourceUrlFormProps) => {
  const { t } = useI18n()
  const [url, setUrl] = useState('')
  const change = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => setUrl(event.target.value),
    [],
  )
  const clear = useCallback(() => setUrl(''), [])
  const submit = useCallback(
    async (event: FormEvent) => {
      event.preventDefault()
      await onIndex(withScheme(url), clear)
    },
    [onIndex, url, clear],
  )
  const isValid = isHttpUrl(withScheme(url))

  return (
    <form className="flex flex-col gap-2" onSubmit={submit}>
      <div className={URL_FORM}>
        <Input
          type="text"
          inputMode="url"
          value={url}
          maxLength={SOURCE_URL_MAX_LENGTH}
          placeholder={t('sources.url.placeholder')}
          aria-label={t('sources.url.label')}
          disabled={pending}
          onChange={change}
        />
        <Button
          type="submit"
          size={ButtonSize.Sm}
          loading={pending}
          disabled={disabled || !isValid}
        >
          {t('sources.url.index')}
        </Button>
      </div>
      <Show when={pending}>
        <p role="status" className={`${INDEXING_NOTICE} ${TEXT_MUTED}`}>
          <Spinner />
          {t('sources.url.indexing')}
        </p>
      </Show>
    </form>
  )
}
