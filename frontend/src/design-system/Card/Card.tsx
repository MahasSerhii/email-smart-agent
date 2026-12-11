import type { HTMLAttributes, ReactNode } from 'react'

import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../utils/cn'
import { Show } from '../Show/Show'
import { CARD_BODY_SCROLL, ROW_BETWEEN, STACK, TEXT_HEADING } from '../styles'

export enum CardVariant {
  Default = 'default',
  Muted = 'muted',
  Outline = 'outline',
}

export enum CardPadding {
  None = 'none',
  Sm = 'sm',
  Md = 'md',
  Lg = 'lg',
}

export const cardVariants = cva('rounded-2xl', {
  variants: {
    variant: {
      [CardVariant.Default]: 'border border-border bg-card text-card-foreground',
      [CardVariant.Muted]: 'bg-secondary text-secondary-foreground',
      [CardVariant.Outline]: 'border border-border',
    },
    padding: {
      [CardPadding.None]: 'p-0',
      [CardPadding.Sm]: 'p-3',
      [CardPadding.Md]: 'p-5',
      [CardPadding.Lg]: 'p-8',
    },
  },
  defaultVariants: { variant: CardVariant.Default, padding: CardPadding.Md },
})

export type CardProps = Omit<HTMLAttributes<HTMLDivElement>, 'title'> &
  VariantProps<typeof cardVariants> & {
    title?: ReactNode
    actions?: ReactNode
    scrollBody?: boolean
  }

export const Card = ({
  variant,
  padding,
  title,
  actions,
  scrollBody = false,
  className,
  children,
  ...rest
}: CardProps) => (
  <section {...rest} className={cn(cardVariants({ variant, padding }), STACK, className)}>
    <Show when={title}>
      {(heading) => (
        <header className={ROW_BETWEEN}>
          <h2 className={TEXT_HEADING}>{heading}</h2>
          {actions}
        </header>
      )}
    </Show>
    <Show when={scrollBody} fallback={children}>
      <div className={CARD_BODY_SCROLL}>{children}</div>
    </Show>
  </section>
)
