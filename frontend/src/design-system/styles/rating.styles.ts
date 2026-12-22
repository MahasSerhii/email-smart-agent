import { CLICKABLE, FOCUS_RING } from './focus.styles'

export const RATING_GROUP = 'flex items-center gap-1'
export const RATING_STAR = ['rounded p-0.5 transition-colors', CLICKABLE, ...FOCUS_RING]
export const RATING_STAR_ON = 'text-amber-500'
export const RATING_STAR_OFF = 'text-muted-foreground/50 hover:text-amber-400'
export const RATING_STAR_FILL = 'fill-current'
export const CHECKBOX_ROW = ['flex items-center gap-2 text-sm', CLICKABLE]
