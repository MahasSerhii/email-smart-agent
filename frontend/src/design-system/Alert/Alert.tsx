import type { HTMLAttributes } from 'react'

import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../utils/cn'

export enum AlertVariant {
  Info = 'info',
  Success = 'success',
  Danger = 'danger',
  Warning = 'warning',
}

export const alertVariants = cva('rounded-xl border px-3 py-2 text-sm', {
  variants: {
    variant: {
      [AlertVariant.Info]: 'border-primary/30 bg-primary/10',
      [AlertVariant.Success]: 'border-success/30 bg-success/10',
      [AlertVariant.Danger]: 'border-danger/30 bg-danger/10 text-danger',
      [AlertVariant.Warning]: 'border-warning/40 bg-warning/10',
    },
  },
  defaultVariants: { variant: AlertVariant.Info },
})

export type AlertProps = HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>

export const Alert = ({ variant, className, ...rest }: AlertProps) => (
  <div role="alert" {...rest} className={cn(alertVariants({ variant }), className)} />
)
