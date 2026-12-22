import { cva } from 'class-variance-authority'

export const LIST_RESET = 'divide-y divide-border'
export const BADGE_ROW = 'flex flex-wrap items-center gap-1.5'
export const ACTION_ROW = 'flex flex-wrap items-center gap-2'
export const MANUAL_AI_PANEL = 'mt-2 border-t border-white/10 pt-4'
export const EMPTY_STATE_STEPS = 'list-decimal space-y-1 pl-5 text-sm text-muted-foreground'
export const DIALOG_SUBJECT = 'break-words font-medium'
export const SECTION_TITLE = 'text-sm font-semibold'
export const REVIEW_COLUMN = 'flex flex-col gap-5'
export const EMAIL_BODY =
  'max-h-80 shrink-0 overflow-y-auto whitespace-pre-wrap break-words text-sm leading-relaxed'
export const STEP_ROW = 'flex flex-col gap-1 rounded-xl border border-border px-3 py-2 text-sm'
export const STEP_DETAIL = 'break-words font-mono text-xs text-muted-foreground'
export const DRAFT_FIELD = 'min-h-56 font-sans leading-relaxed'
export const INSTRUCTION_FIELD_STYLE = 'min-h-16'
export const EMPTY_STATE = 'py-10 text-center text-sm text-muted-foreground'
export const LIST_ITEM_BUTTON =
  'flex w-full min-w-0 flex-1 cursor-pointer flex-col gap-1 px-3 py-2 text-left'
export const BULK_BAR = 'flex min-h-9 shrink-0 items-center gap-3 px-3'
export const BULK_BAR_ACTIONS = 'flex flex-wrap items-center gap-1'
export const LIST_ROW =
  'group flex items-start gap-1 rounded-xl px-1 transition-colors hover:bg-foreground/5 focus-within:bg-foreground/5'
export const LIST_ROW_SELECTED = 'bg-primary/10 hover:bg-primary/15'
export const ROW_LEADING = 'flex shrink-0 items-center gap-0.5 self-start pl-2 pt-1.5'
export const ROW_ACTIONS =
  'flex shrink-0 items-center gap-0.5 self-start pt-1 opacity-60 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100'
export const OUTBOX_ITEM = 'flex flex-col gap-1 py-3'

export const inboxItemVariants = cva(
  'flex w-full flex-col gap-0.5 rounded-xl px-3 py-1.5 text-left transition-colors',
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

export const SIDE_PANEL = 'flex flex-col gap-3 rounded-xl border border-border p-4'
export const MESSAGE_CARD = 'flex flex-col gap-3 rounded-xl border border-border p-4'
export const MESSAGE_TOOLBAR = 'flex flex-wrap items-center gap-1'
export const ORIGINAL_TEXT = 'font-mono text-xs'
export const MESSAGE_HEAD = 'flex items-center gap-3'
export const AVATAR =
  'flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-semibold text-primary'
export const REVIEW_HEADER = 'flex flex-wrap items-start justify-between gap-3'
export const REVIEW_TITLE = 'min-w-0 flex-1 truncate text-lg font-semibold'
export const TRANSLATION_NOTICE = 'flex flex-wrap items-center justify-between gap-2'
export const LIST_ROW_PROCESSING = 'bg-primary/5'
export const PROCESSING_NOTE = 'flex animate-pulse items-center gap-2 text-sm text-primary'
export const TRANSLATE_SELECT = 'h-8 w-auto min-w-0 py-0 text-sm'
