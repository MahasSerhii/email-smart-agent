'use client'

import { Show } from '@design-system'

import { ReplySourceNote } from '@components/ReplySourceNote/ReplySourceNote'
import { SourcesUsed } from '@components/SourcesUsed/SourcesUsed'
import type { ReplySource } from '@constants/api.enums'
import type { SourceUseView } from '@generated/openapi'

export type ReplyNotesProps = {
  source: string | null | undefined
  sent: boolean
  sources: SourceUseView[]
}

export const ReplyNotes = ({ source, sent, sources }: ReplyNotesProps) => (
  <>
    <Show when={source}>
      {(value) => <ReplySourceNote source={value as ReplySource} sent={sent} />}
    </Show>
    <SourcesUsed sources={sources} />
  </>
)
