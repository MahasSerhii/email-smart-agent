import { BULK_FLAGS, BulkAction } from '@constants/bulk.constants'

import { deleteEmail, restoreEmail, trashEmail, updateEmailFlags } from './emails.requests'

export const applyBulk = (id: string, action: BulkAction): Promise<void> => {
  if (action === BulkAction.Trash) return trashEmail(id)
  if (action === BulkAction.Restore) return restoreEmail(id)
  if (action === BulkAction.DeleteForever) return deleteEmail(id)
  const flags = BULK_FLAGS[action]
  return flags ? updateEmailFlags(id, flags) : Promise.resolve()
}
