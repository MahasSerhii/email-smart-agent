'use client'

import { useCallback, type ReactNode } from 'react'

import {
  Badge,
  BadgeVariant,
  Button,
  ButtonSize,
  ButtonVariant,
  EyeIcon,
  EyeOffIcon,
  PencilIcon,
  Show,
  StarIcon,
  TrashIcon,
} from '@design-system'
import {
  MANAGER_ROW,
  MANAGER_ROW_ACTIONS,
  MANAGER_ROW_TEXT,
} from '@design-system/styles/manage.styles'
import { TEXT_MUTED } from '@design-system/styles/text.styles'

import { useI18n } from '@contexts/I18nContext'

export type ManagerRowProps = {
  id: string
  title: ReactNode
  subtitle?: string
  enabled?: boolean
  isDefault?: boolean
  busy?: boolean
  onEdit: (id: string) => void
  onToggle?: (id: string) => void
  onToggleDefault?: (id: string) => void
  onDelete: (id: string) => void
  footer?: ReactNode
}

export const ManagerRow = ({
  id,
  title,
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
  const remove = useCallback(() => onDelete(id), [onDelete, id])
  return (
    <li>
      <div className={MANAGER_ROW}>
        <div className={MANAGER_ROW_TEXT}>
          <span className="flex flex-wrap items-center gap-2 font-medium">
            {title}
            <Show when={isDefault}>
              <Badge variant={BadgeVariant.Success}>{t('manage.default')}</Badge>
            </Show>
            <Show when={!enabled}>
              <Badge>{t('manage.hidden')}</Badge>
            </Show>
          </span>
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
            <Button
              variant={ButtonVariant.Ghost}
              size={ButtonSize.IconRound}
              aria-label={isDefault ? t('manage.unsetDefault') : t('manage.setDefault')}
              aria-pressed={isDefault}
              disabled={busy || !enabled}
              onClick={toggleDefault}
            >
              <StarIcon className={`size-4 ${isDefault ? 'fill-current text-warning' : ''}`} />
            </Button>
          </Show>
          <Show when={onToggle}>
            <Button
              variant={ButtonVariant.Ghost}
              size={ButtonSize.IconRound}
              aria-label={enabled ? t('manage.hide') : t('manage.show')}
              disabled={busy}
              onClick={toggle}
            >
              <Show when={enabled} fallback={<EyeOffIcon className="size-4" />}>
                <EyeIcon className="size-4" />
              </Show>
            </Button>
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
      {footer}
    </li>
  )
}
