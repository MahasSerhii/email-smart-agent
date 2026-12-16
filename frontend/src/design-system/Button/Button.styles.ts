import { cva } from 'class-variance-authority'

import { CLICKABLE, DISABLED_STATE, FOCUS_RING } from '../styles/focus.styles'
import { ButtonSize, ButtonVariant } from './Button.types'

const BUTTON_BASE = [
  'inline-flex shrink-0 items-center justify-center gap-2',
  'rounded-full font-semibold transition-colors',
  CLICKABLE,
  ...FOCUS_RING,
  ...DISABLED_STATE,
]

export const buttonVariants = cva(BUTTON_BASE, {
  variants: {
    variant: {
      [ButtonVariant.Primary]: 'bg-primary text-primary-foreground hover:bg-primary/90',
      [ButtonVariant.Secondary]: 'bg-secondary text-secondary-foreground hover:bg-secondary/80',
      [ButtonVariant.Outline]: 'border border-border-strong bg-transparent hover:bg-foreground/10',
      [ButtonVariant.Ghost]: 'hover:bg-foreground/10',
      [ButtonVariant.Link]:
        'text-primary underline-offset-4 hover:underline rounded-none focus-visible:rounded-sm',
      [ButtonVariant.Danger]: 'bg-danger text-danger-foreground hover:bg-danger/90',
    },
    size: {
      [ButtonSize.Sm]: 'h-[38px] px-[1.05rem] text-[0.85rem]',
      [ButtonSize.Md]: 'h-10 px-5 text-sm',
      [ButtonSize.Lg]: 'h-12 px-6 text-base',
      [ButtonSize.Inline]: 'h-auto p-0 text-sm',
      [ButtonSize.Icon]: 'size-10',
      [ButtonSize.IconSm]: 'size-6',
      [ButtonSize.IconRound]: 'size-9 shrink-0',
    },
    fullWidth: { true: 'w-full', false: '' },
  },
  defaultVariants: { variant: ButtonVariant.Primary, size: ButtonSize.Md, fullWidth: false },
})
