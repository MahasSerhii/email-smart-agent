import type { ReactNode } from 'react'

type Renderable<T> = ReactNode | ((value: T) => ReactNode)

export type ShowProps<T> = {
  when: T | false | null | undefined | 0 | ''
  fallback?: ReactNode
  children: Renderable<T>
}

export const Show = <T,>({ when, fallback = null, children }: ShowProps<T>) => {
  if (!when) return <>{fallback}</>
  const content = typeof children === 'function' ? children(when) : children
  return <>{content}</>
}

export type HideProps = { when: boolean; children: ReactNode }

export const Hide = ({ when, children }: HideProps) => (when ? null : <>{children}</>)
