import { RunStatus } from '@constants/api.enums'
import { StatusSlot } from '@constants/status-slot.constants'

export const primaryStatus = (
  run: string | null,
  draft: string | null,
  thread: string | null,
): StatusSlot => {
  if (run === RunStatus.Failed || run === RunStatus.Escalated) return StatusSlot.Run
  if (draft !== null) return StatusSlot.Draft
  if (run !== null) return StatusSlot.Run
  if (thread !== null) return StatusSlot.Thread
  return StatusSlot.None
}
