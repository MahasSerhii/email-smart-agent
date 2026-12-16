'use client'

import {
  useCallback,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type MouseEvent,
  type Ref,
} from 'react'

import type { VariantProps } from 'class-variance-authority'

import { cn } from '../utils/cn'
import { Show } from '../Show/Show'
import { Spinner } from '../Spinner/Spinner'
import { buttonVariants } from './Button.styles'
import { ButtonSize } from './Button.types'

const ICON_ONLY_SIZES: (ButtonSize | null | undefined)[] = [
  ButtonSize.Icon,
  ButtonSize.IconSm,
  ButtonSize.IconRound,
]

type ClickResult = void | Promise<void>

export type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean
    spinner?: boolean
    onClick?: (event: MouseEvent<HTMLButtonElement>) => ClickResult
    ref?: Ref<HTMLButtonElement>
  }

export const Button = ({
  variant,
  size,
  fullWidth,
  loading = false,
  spinner = true,
  disabled,
  onClick,
  type = 'button',
  className,
  children,
  ...rest
}: ButtonProps) => {
  const [isPending, setIsPending] = useState(false)
  const inFlight = useRef(false)

  const handleClick = useCallback(
    async (event: MouseEvent<HTMLButtonElement>) => {
      if (!onClick || inFlight.current) return
      const result = onClick(event)
      if (!(result instanceof Promise)) return
      inFlight.current = true
      setIsPending(true)
      try {
        await result
      } finally {
        inFlight.current = false
        setIsPending(false)
      }
    },
    [onClick],
  )

  const isBusy = loading || isPending
  const replacesContent = isBusy && spinner && ICON_ONLY_SIZES.includes(size)

  return (
    <button
      {...rest}
      title={rest.title ?? rest['aria-label']}
      type={type}
      disabled={disabled || isBusy}
      aria-busy={isBusy}
      onClick={handleClick}
      className={cn(buttonVariants({ variant, size, fullWidth }), className)}
    >
      <Show when={isBusy && spinner}>
        <Spinner />
      </Show>
      <Show when={!replacesContent}>{children}</Show>
    </button>
  )
}
