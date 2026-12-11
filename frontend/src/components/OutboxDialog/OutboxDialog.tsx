'use client'

import {
  Alert,
  AlertVariant,
  Modal,
  ModalSize,
  Show,
  STACK,
  TEXT_BODY,
  TEXT_MUTED,
} from '@design-system'
import { EMPTY_STATE, LIST_RESET, OUTBOX_ITEM } from '@design-system/styles/email.styles'

import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { OUTBOX_PREVIEW_LENGTH } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import { useOutbox } from '@hooks/useOutbox'
import { formatDateTime, truncate } from '@utils/email-format'

export type OutboxDialogProps = {
  open: boolean
  sendingEnabled: boolean
  onClose: () => void
}

export const OutboxDialog = ({ open, sendingEnabled, onClose }: OutboxDialogProps) => {
  const { t, locale } = useI18n()
  const { items, loading, error } = useOutbox(open)

  return (
    <Modal
      open={open}
      title={t('outbox.title')}
      closeLabel={t('outbox.close')}
      size={ModalSize.Lg}
      onClose={onClose}
    >
      <div className={STACK}>
        <Alert variant={AlertVariant.Info}>
          {sendingEnabled ? t('outbox.sendingOn') : t('outbox.sendingOff')}
        </Alert>
        <ErrorNotice error={error} />
        <Show when={loading && items.length === 0}>
          <p className={TEXT_MUTED}>{t('outbox.loading')}</p>
        </Show>
        <Show
          when={items.length > 0}
          fallback={<p className={EMPTY_STATE}>{loading ? '' : t('outbox.empty')}</p>}
        >
          <ul className={LIST_RESET} aria-label={t('outbox.title')}>
            {items.map((item) => (
              <li key={item.id} className={OUTBOX_ITEM}>
                <span className="font-medium">{item.subject}</span>
                <span className={TEXT_MUTED}>
                  {t('outbox.to', { address: item.toAddress })} ·{' '}
                  {formatDateTime(item.createdAt, locale)}
                </span>
                <p className={TEXT_BODY}>{truncate(item.body, OUTBOX_PREVIEW_LENGTH)}</p>
              </li>
            ))}
          </ul>
        </Show>
      </div>
    </Modal>
  )
}
