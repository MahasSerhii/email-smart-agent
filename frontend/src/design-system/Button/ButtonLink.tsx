import type { AnchorHTMLAttributes } from 'react'

import type { VariantProps } from 'class-variance-authority'

import { cn } from '../utils/cn'
import { buttonVariants } from './Button.styles'

export type ButtonLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> &
  VariantProps<typeof buttonVariants> & {
    href: string
    external?: boolean
  }

export const ButtonLink = ({
  variant,
  size,
  fullWidth,
  external = false,
  className,
  ...rest
}: ButtonLinkProps) => (
  <a
    {...rest}
    {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    className={cn(buttonVariants({ variant, size, fullWidth }), className)}
  />
)
