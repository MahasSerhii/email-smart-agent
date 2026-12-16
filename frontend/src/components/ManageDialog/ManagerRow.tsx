'use client'

import { useCallback, type ReactNode } from 'react'

import {
  Button,
  ButtonSize,
  ButtonVariant,
  PencilIcon,
  Show,
  Switch,
  TrashIcon,
  cn,
} from '@design-system'
import {
  MANAGER_ROW,
  MANAGER_ROW_ACTIONS,
  MANAGER_ROW_FOOTER,
  MANAGER_ROW_TEXT,
  ROW_DIMMED,
} from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { ConfirmDeleteDialog } from '@components/ConfirmDeleteDialog/ConfirmDeleteDialog'
import { useI18n } from '@contexts/I18nContext'
import { useConfirmDelete } from '@hooks/useConfirmDelete'

export type ManagerRowProps = {
  id: string
  title: ReactNode
  itemName?: string
  subtitle?: string
  enabled?: boolean
  isDefault?: boolean
  busy?: boolean
  onEdit: (id: string) => void
  onToggle?: (id: string) => void
  onToggleDefault?: (id: string) => void
  onDelete: (id: string) => Promise<void>
  footer?: ReactNode
}

export const ManagerRow = ({
  id,
  title,
  itemName,
  subtitle,
  enabled = true,
  isDefault = false,
  busy,
  onEdit,
  onToggle,
  onToggleDefault,
  onDelete,
  footer,
}: ManagerRowProps) => {
  const { t } = useI18n()
  const edit = useCallback(() => onEdit(id), [onEdit, id])
  const toggle = useCallback(() => onToggle?.(id), [onToggle, id])
  const toggleDefault = useCallback(() => onToggleDefault?.(id), [onToggleDefault, id])
  const confirmDelete = useConfirmDelete(onDelete)
  const remove = useCallback(() => confirmDelete.request(id), [confirmDelete, id])
  return (
    <li>
      <div className={MANAGER_ROW}>
        <div className={cn(MANAGER_ROW_TEXT, !enabled && ROW_DIMMED)}>
          <span className="flex flex-wrap items-center gap-2 font-medium">{title}</span>
          <Show when={subtitle}>{(text) => <span className={TEXT_MUTED}>{text}</span>}</Show>
        </div>
        <div className={MANAGER_ROW_ACTIONS}>
          <Button
            variant={ButtonVariant.Ghost}
            size={ButtonSize.IconRound}
            aria-label={t('manage.edit')}
            disabled={busy}
            onClick={edit}
          >
            <PencilIcon className="size-4" />
          </Button>
          <Show when={onToggleDefault}>
            <Switch
              checked={isDefault}
              disabled={busy || !enabled}
              title={isDefault ? t('manage.unsetDefault') : t('manage.setDefault')}
              onChange={toggleDefault}
            >
              {t('manage.default')}
            </Switch>
          </Show>
          <Show when={onToggle}>
            <Switch
              checked={enabled}
              disabled={busy}
              title={enabled ? t('manage.hide') : t('manage.show')}
              onChange={toggle}
            >
              {t(enabled ? 'manage.visible' : 'manage.hidden')}
            </Switch>
          </Show>
          <Button
            variant={ButtonVariant.Ghost}
            size={ButtonSize.IconRound}
            aria-label={t('manage.delete')}
            disabled={busy}
            onClick={remove}
          >
            <TrashIcon className="size-4" />
          </Button>
        </div>
      </div>
      <ConfirmDeleteDialog
        state={confirmDelete}
        message="confirm.message.item"
        subject={itemName ?? (typeof title === 'string' ? title : undefined)}
      />
      <Show when={footer}>{(content) => <div className={MANAGER_ROW_FOOTER}>{content}</div>}</Show>
    </li>
  )
}
