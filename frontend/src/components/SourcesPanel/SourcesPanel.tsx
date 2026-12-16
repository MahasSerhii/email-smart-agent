'use client'

import { useCallback, useState } from 'react'

import {
  Badge,
  cn,
  Button,
  ButtonSize,
  ButtonVariant,
  PencilIcon,
  PlusIcon,
  Show,
  STACK,
  Switch,
  TEXT_MUTED,
  TrashIcon,
} from '@design-system'
import {
  MANAGER_LIST,
  MANAGER_ROW_ACTIONS,
  MANAGER_ROW_TEXT,
  ROW_DIMMED,
  SOURCE_EDITOR_BOX,
} from '@design-system/styles/manage.styles'

import { ConfirmDeleteDialog } from '@components/ConfirmDeleteDialog/ConfirmDeleteDialog'
import { AddSourceDialog } from '@components/AddSourceDialog/AddSourceDialog'
import { SourceEditor } from '@components/SourceEditor/SourceEditor'
import { SourceKind } from '@constants/api.enums'
import { useI18n } from '@contexts/I18nContext'
import { useConfirmDelete } from '@hooks/useConfirmDelete'
import type { useSources } from '@hooks/useSources'
import { formatFileSize } from '@utils/attachment-files'

export type SourcesPanelProps = { state: ReturnType<typeof useSources> }

export const SourcesPanel = ({ state }: SourcesPanelProps) => {
  const { t } = useI18n()
  const { sources, isBusy, add, addUrl, toggle, remove, refresh } = state
  const [openId, setOpenId] = useState<string | null>(null)
  const toggleEditor = useCallback(
    (id: string) => () => setOpenId((current) => (current === id ? null : id)),
    [],
  )
  const closeEditor = useCallback(() => setOpenId(null), [])
  const [adding, setAdding] = useState(false)
  const openAdd = useCallback(() => setAdding(true), [])
  const closeAdd = useCallback(() => setAdding(false), [])
  const uploadFiles = useCallback((files: File[]) => add.run(files, closeAdd), [add, closeAdd])
  const indexUrl = useCallback(
    (url: string, onDone: () => void) =>
      addUrl.run(url, (id) => {
        setOpenId(id)
        onDone()
        closeAdd()
      }),
    [addUrl, closeAdd],
  )
  const changeEnabled = useCallback(
    (id: string) => (enabled: boolean) => toggle.run(id, enabled),
    [toggle],
  )
  const confirmDelete = useConfirmDelete(remove.run)

  return (
    <section className={STACK}>
      <p className={TEXT_MUTED}>{t('sources.hint')}</p>
      <Show when={sources.length === 0}>
        <p className={TEXT_MUTED}>{t('sources.empty')}</p>
      </Show>
      <ul className={MANAGER_LIST}>
        {sources.map((item) => (
          <li key={item.id} className="py-3">
            <div className="flex items-start justify-between gap-3">
              <div className={cn(MANAGER_ROW_TEXT, !item.enabled && ROW_DIMMED)}>
                <span className="flex min-w-0 items-center gap-2 font-medium">
                  <span className="truncate">{item.name}</span>
                  <Badge>{t(`sources.kind.${item.kind}`)}</Badge>
                </span>
                <span className={TEXT_MUTED}>
                  {item.filename} · {formatFileSize(item.sizeBytes)}
                </span>
              </div>
              <div className={MANAGER_ROW_ACTIONS}>
                <Switch checked={item.enabled} disabled={isBusy} onChange={changeEnabled(item.id)}>
                  {t(item.enabled ? 'sources.enabled' : 'sources.disabled')}
                </Switch>
                <Button
                  variant={ButtonVariant.Ghost}
                  size={ButtonSize.IconRound}
                  aria-pressed={openId === item.id}
                  aria-label={t('sources.edit', { name: item.name })}
                  title={t('sources.edit', { name: item.name })}
                  onClick={toggleEditor(item.id)}
                >
                  <PencilIcon className="size-4" />
                </Button>
                <Button
                  variant={ButtonVariant.Ghost}
                  size={ButtonSize.IconRound}
                  disabled={isBusy}
                  aria-label={t('sources.remove', { name: item.name })}
                  onClick={confirmDelete.ask(item.id)}
                >
                  <TrashIcon className="size-4" />
                </Button>
              </div>
            </div>
            <Show when={openId === item.id}>
              <div className={`${SOURCE_EDITOR_BOX} my-3`}>
                <SourceEditor
                  id={item.id}
                  isImage={item.kind === SourceKind.Image}
                  onSaved={refresh}
                  onClose={closeEditor}
                />
              </div>
            </Show>
          </li>
        ))}
      </ul>
      <div>
        <Button variant={ButtonVariant.Outline} disabled={isBusy} onClick={openAdd}>
          <PlusIcon className="size-4" />
          {t('manage.add')}
        </Button>
      </div>
      <AddSourceDialog
        open={adding}
        uploading={add.isPending}
        indexing={addUrl.isPending}
        error={add.error ?? addUrl.error}
        onUpload={uploadFiles}
        onIndex={indexUrl}
        onClose={closeAdd}
      />
      <ConfirmDeleteDialog
        state={confirmDelete}
        message="confirm.message.source"
        subject={sources.find((source) => source.id === confirmDelete.targetId)?.name}
      />
    </section>
  )
}
