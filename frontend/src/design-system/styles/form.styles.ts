import { DISABLED_STATE, FOCUS_RING } from './focus.styles'

const FIELD_COMMON = ['w-full text-sm placeholder:text-muted-foreground', ...DISABLED_STATE]

export const FIELD_BOXED = [
  ...FIELD_COMMON,
  'rounded-xl border bg-background px-3 py-2',
  ...FOCUS_RING,
]

export const FIELD_BARE = [
  ...FIELD_COMMON,
  'border-0 bg-transparent outline-none focus:outline-none',
]

export const FIELD_VALID = 'border-border'
export const FIELD_INVALID = 'border-danger'

export const SELECT_WRAPPER = 'relative'
export const SELECT_FIELD = 'cursor-pointer appearance-none pr-10'
export const SELECT_ARROW =
  'pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground'
