import type { HTMLAttributes } from 'react'

import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../utils/cn'

export enum BadgeVariant {
  Neutral = 'neutral',
  Success = 'success',
  Warning = 'warning',
  Danger = 'danger',
  Info = 'info',
}

export const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
  {
    variants: {
      variant: {
        [BadgeVariant.Neutral]: 'bg-secondary text-secondary-foreground',
        [BadgeVariant.Success]: 'bg-success/15 text-success',
        [BadgeVariant.Warning]: 'bg-warning/15 text-warning',
        [BadgeVariant.Danger]: 'bg-danger/15 text-danger',
        [BadgeVariant.Info]: 'bg-primary/15 text-primary',
      },
    },
    defaultVariants: { variant: BadgeVariant.Neutral },
  },
)

export type BadgeProps = HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeVariants>

export const Badge = ({ variant, className, ...rest }: BadgeProps) => (
  <span {...rest} className={cn(badgeVariants({ variant }), className)} />
)
