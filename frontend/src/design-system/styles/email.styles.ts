import { cva } from 'class-variance-authority'

export const LIST_RESET = 'divide-y divide-border'
export const BADGE_ROW = 'flex flex-wrap items-center gap-1.5'
export const ACTION_ROW = 'flex flex-wrap items-center gap-2'
export const SECTION_TITLE = 'text-sm font-semibold'
export const REVIEW_COLUMN = 'flex flex-col gap-5'
export const EMAIL_BODY =
  'max-h-56 shrink-0 overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-border bg-background p-3 text-sm leading-relaxed'
export const STEP_ROW = 'flex flex-col gap-1 rounded-xl border border-border px-3 py-2 text-sm'
export const STEP_DETAIL = 'break-words font-mono text-xs text-muted-foreground'
export const DRAFT_FIELD = 'min-h-56 font-sans leading-relaxed'
export const INSTRUCTION_FIELD_STYLE = 'min-h-16'
export const EMPTY_STATE = 'py-10 text-center text-sm text-muted-foreground'
export const OUTBOX_ITEM = 'flex flex-col gap-1 py-3'

export const inboxItemVariants = cva(
  'flex w-full flex-col gap-1 rounded-xl px-3 py-2 text-left transition-colors',
  {
    variants: {
      selected: {
        true: 'bg-primary/10',
        false: 'hover:bg-foreground/5',
      },
    },
    defaultVariants: { selected: false },
  },
)
