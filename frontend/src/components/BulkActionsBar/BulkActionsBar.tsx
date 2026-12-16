'use client'

import { useCallback, useMemo, useState, type ChangeEvent } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  Checkbox,
  Select,
  Show,
  SpamIcon,
  StarIcon,
  TrashIcon,
  UndoIcon,
} from '@design-system'
import { BULK_BAR, BULK_BAR_ACTIONS } from '@design-system/styles/email.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { EmailView } from '@constants/api.enums'
import { BULK_LABELS, BULK_STATUS_ACTIONS, BulkAction } from '@constants/bulk.constants'
import { STATUS_ITEMS } from '@constants/sidebar.constants'
import { useI18n } from '@contexts/I18nContext'
import type { useEmailSelection } from '@hooks/useEmailSelection'

export type BulkActionsBarProps = {
  view: EmailView
  total: number
  selection: ReturnType<typeof useEmailSelection>
  busy: boolean
  onAction: (action: BulkAction) => Promise<void>
}

const ICON = 'size-4'

export const BulkActionsBar = ({ view, total, selection, busy, onAction }: BulkActionsBarProps) => {
  const { t } = useI18n()
  const [confirming, setConfirming] = useState(false)
  const { count, clear } = selection
  const isTrash = view === EmailView.Trash
  const isSpam = view === EmailView.Spam
  const run = useCallback(
    (action: BulkAction) => async () => {
      setConfirming(false)
      await onAction(action)
      clear()
    },
    [onAction, clear],
  )
  const askConfirm = useCallback(() => setConfirming(true), [])
  const changeStatus = useCallback(
    async (event: ChangeEvent<HTMLSelectElement>) => {
      const item = STATUS_ITEMS.find((entry) => entry.status === event.target.value)
      if (item) await run(BULK_STATUS_ACTIONS[item.status])()
    },
    [run],
  )
  const icons = useMemo(
    () => ({
      [BulkAction.Star]: <StarIcon className={ICON} />,
      [BulkAction.Spam]: <SpamIcon className={ICON} />,
      [BulkAction.NotSpam]: <SpamIcon className={ICON} />,
      [BulkAction.Trash]: <TrashIcon className={ICON} />,
      [BulkAction.Restore]: <UndoIcon className={ICON} />,
    }),
    [],
  )
  const iconButton = (action: keyof typeof icons) => (
    <Button
      variant={ButtonVariant.Ghost}
      size={ButtonSize.IconRound}
      disabled={busy}
      aria-label={t(BULK_LABELS[action])}
      title={t(BULK_LABELS[action])}
      onClick={run(action)}
    >
      {icons[action]}
    </Button>
  )

  return (
    <div className={BULK_BAR}>
      <Checkbox
        checked={selection.allSelected}
        indeterminate={count > 0}
        disabled={busy || total === 0}
        label={t('bulk.selectAll')}
        onChange={selection.toggleAll}
      />
      <Show when={count > 0} fallback={<span className={TEXT_MUTED}>{t('bulk.selectAll')}</span>}>
        <span className="text-sm font-medium">{t('bulk.selected', { count })}</span>
        <div className={BULK_BAR_ACTIONS}>
          <Show
            when={isTrash}
            fallback={
              <>
                {iconButton(BulkAction.Star)}
                {iconButton(isSpam ? BulkAction.NotSpam : BulkAction.Spam)}
                {iconButton(BulkAction.Trash)}
                <Select
                  aria-label={t('bulk.setStatus')}
                  value=""
                  disabled={busy}
                  onChange={changeStatus}
                >
                  <option value="" disabled>
                    {t('bulk.setStatus')}
                  </option>
                  {STATUS_ITEMS.map((item) => (
                    <option key={item.status} value={item.status}>
                      {t(item.label)}
                    </option>
                  ))}
                </Select>
              </>
            }
          >
            {iconButton(BulkAction.Restore)}
            <Show
              when={confirming}
              fallback={
                <Button
                  variant={ButtonVariant.Outline}
                  size={ButtonSize.Sm}
                  disabled={busy}
                  onClick={askConfirm}
                >
                  <TrashIcon className={ICON} />
                  {t('bulk.deleteForever')}
                </Button>
              }
            >
              <Button
                variant={ButtonVariant.Danger}
                size={ButtonSize.Sm}
                loading={busy}
                onClick={run(BulkAction.DeleteForever)}
              >
                {t('bulk.confirmDelete', { count })}
              </Button>
            </Show>
          </Show>
        </div>
      </Show>
    </div>
  )
}
