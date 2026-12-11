'use client'

import { useCallback, useEffect, useId, type MouseEvent, type ReactNode } from 'react'

import { Button } from '../Button/Button'
import { ButtonSize, ButtonVariant } from '../Button/Button.types'
import { cn } from '../utils/cn'
import { CloseIcon } from '../Icons/Icons'
import { Show } from '../Show/Show'
import {
  MODAL_BODY,
  MODAL_HEADER,
  MODAL_OVERLAY,
  MODAL_PANEL,
  MODAL_SIZE,
  ModalSize,
  TEXT_HEADING,
} from '../styles'

const ESCAPE_KEY = 'Escape'

export type ModalProps = {
  open: boolean
  title: string
  closeLabel: string
  onClose: () => void
  size?: ModalSize
  children: ReactNode
}

export const Modal = ({
  open,
  title,
  closeLabel,
  onClose,
  size = ModalSize.Md,
  children,
}: ModalProps) => {
  const titleId = useId()

  useEffect(() => {
    if (!open) return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === ESCAPE_KEY) onClose()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  const closeOnBackdrop = useCallback(
    (event: MouseEvent<HTMLDivElement>) => {
      if (event.target === event.currentTarget) onClose()
    },
    [onClose],
  )

  return (
    <Show when={open}>
      <div className={MODAL_OVERLAY} onMouseDown={closeOnBackdrop}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className={cn(MODAL_PANEL, MODAL_SIZE[size])}
        >
          <div className={MODAL_HEADER}>
            <h2 id={titleId} className={cn(TEXT_HEADING, 'min-w-0 truncate')} title={title}>
              {title}
            </h2>
            <Button
              variant={ButtonVariant.Ghost}
              size={ButtonSize.IconSm}
              aria-label={closeLabel}
              onClick={onClose}
            >
              <CloseIcon />
            </Button>
          </div>
          <div className={MODAL_BODY}>{children}</div>
        </div>
      </div>
    </Show>
  )
}
