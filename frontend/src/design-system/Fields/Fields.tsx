import type { InputHTMLAttributes, Ref, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react'

import { cva, type VariantProps } from 'class-variance-authority'

import { cn } from '../utils/cn'
import { ChevronDownIcon } from '../Icons/Icons'
import {
  FIELD_BARE,
  FIELD_BOXED,
  FIELD_INVALID,
  FIELD_VALID,
  SELECT_ARROW,
  SELECT_FIELD,
  SELECT_WRAPPER,
} from '../styles'

export const fieldVariants = cva([], {
  variants: {
    invalid: { true: FIELD_INVALID, false: FIELD_VALID },
    bare: { true: FIELD_BARE, false: FIELD_BOXED },
  },
  defaultVariants: { invalid: false, bare: false },
})

type FieldVariantProps = VariantProps<typeof fieldVariants>

export type InputProps = InputHTMLAttributes<HTMLInputElement> &
  FieldVariantProps & { ref?: Ref<HTMLInputElement> }

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> &
  FieldVariantProps & { ref?: Ref<HTMLTextAreaElement> }

export type SelectProps = SelectHTMLAttributes<HTMLSelectElement> &
  FieldVariantProps & { ref?: Ref<HTMLSelectElement>; wrapperClassName?: string }

export const Input = ({ invalid, className, ...rest }: InputProps) => (
  <input
    {...rest}
    aria-invalid={Boolean(invalid)}
    className={cn(fieldVariants({ invalid }), 'h-10', className)}
  />
)

export const Textarea = ({ invalid, bare, className, ...rest }: TextareaProps) => (
  <textarea
    {...rest}
    aria-invalid={Boolean(invalid)}
    className={cn(fieldVariants({ invalid, bare }), 'min-h-24', className)}
  />
)

export const Select = ({ invalid, className, wrapperClassName, ...rest }: SelectProps) => (
  <div className={cn(SELECT_WRAPPER, wrapperClassName)}>
    <select
      {...rest}
      aria-invalid={Boolean(invalid)}
      className={cn(fieldVariants({ invalid }), SELECT_FIELD, 'h-10', className)}
    />
    <ChevronDownIcon className={SELECT_ARROW} />
  </div>
)
