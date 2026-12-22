import { LabelColor } from '@constants/api.enums'

export const LABEL_COLOR_CLASSES: Record<LabelColor, string> = {
  [LabelColor.Slate]: 'bg-slate-500/15 text-slate-300',
  [LabelColor.Red]: 'bg-red-500/15 text-red-300',
  [LabelColor.Orange]: 'bg-orange-500/15 text-orange-300',
  [LabelColor.Amber]: 'bg-amber-500/15 text-amber-300',
  [LabelColor.Green]: 'bg-green-500/15 text-green-300',
  [LabelColor.Teal]: 'bg-teal-500/15 text-teal-300',
  [LabelColor.Blue]: 'bg-blue-500/15 text-blue-300',
  [LabelColor.Violet]: 'bg-violet-500/15 text-violet-300',
  [LabelColor.Pink]: 'bg-pink-500/15 text-pink-300',
}

export const LABEL_DOT_CLASSES: Record<LabelColor, string> = {
  [LabelColor.Slate]: 'bg-slate-500',
  [LabelColor.Red]: 'bg-red-500',
  [LabelColor.Orange]: 'bg-orange-500',
  [LabelColor.Amber]: 'bg-amber-500',
  [LabelColor.Green]: 'bg-green-500',
  [LabelColor.Teal]: 'bg-teal-500',
  [LabelColor.Blue]: 'bg-blue-500',
  [LabelColor.Violet]: 'bg-violet-500',
  [LabelColor.Pink]: 'bg-pink-500',
}

export const LABEL_SELECTED_RING = 'ring-2 ring-foreground/60'
export const LABEL_PICKER_ROW = 'flex flex-wrap items-center gap-1.5'
