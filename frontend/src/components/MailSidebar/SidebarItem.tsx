'use client'

import { Button, ButtonSize, ButtonVariant, Show } from '@design-system'
import {
  SIDEBAR_ITEM,
  SIDEBAR_ITEM_COUNT,
  SIDEBAR_ITEM_DOT,
  SIDEBAR_ITEM_ICON,
  SIDEBAR_ITEM_LABEL,
} from '@design-system/styles/layout.styles'

import type { SidebarIcon } from '@constants/sidebar.constants'

export type SidebarItemProps = {
  label: string
  count: number
  active?: boolean
  icon?: SidebarIcon
  dotClassName?: string
  onClick: () => void
}

export const SidebarItem = ({
  label,
  count,
  active = false,
  icon: Icon,
  dotClassName,
  onClick,
}: SidebarItemProps) => (
  <Button
    size={ButtonSize.Sm}
    variant={active ? ButtonVariant.Secondary : ButtonVariant.Ghost}
    aria-current={active ? 'page' : undefined}
    className={SIDEBAR_ITEM}
    onClick={onClick}
  >
    <Show when={Icon}>{(Current) => <Current className={SIDEBAR_ITEM_ICON} />}</Show>
    <Show when={dotClassName}>
      {(dot) => <span aria-hidden="true" className={`${SIDEBAR_ITEM_DOT} ${dot}`} />}
    </Show>
    <span className={SIDEBAR_ITEM_LABEL}>{label}</span>
    <span className={SIDEBAR_ITEM_COUNT}>{count}</span>
  </Button>
)
