'use client'

import {
  Card,
  CardVariant,
  Modal,
  ModalSize,
  STACK,
  TEXT_HEADING,
  TEXT_MUTED,
} from '@design-system'
import { ADD_SOURCE_GRID } from '@design-system/styles/manage.styles'

import {
  AttachmentPicker,
  AttachmentPickerStyle,
} from '@components/AttachmentPicker/AttachmentPicker'
import { ErrorNotice } from '@components/ErrorNotice/ErrorNotice'
import { SourceUrlForm } from '@components/SourceUrlForm/SourceUrlForm'
import { useI18n } from '@contexts/I18nContext'

export type AddSourceDialogProps = {
  open: boolean
  uploading: boolean
  indexing: boolean
  error: Error | null
  onUpload: (files: File[]) => Promise<void>
  onIndex: (url: string, onDone: () => void) => Promise<void>
  onClose: () => void
}

export const AddSourceDialog = ({
  open,
  uploading,
  indexing,
  error,
  onUpload,
  onIndex,
  onClose,
}: AddSourceDialogProps) => {
  const { t } = useI18n()
  return (
    <Modal
      open={open}
      title={t('sources.addTitle')}
      closeLabel={t('sources.addClose')}
      size={ModalSize.Lg}
      onClose={onClose}
    >
      <div className={ADD_SOURCE_GRID}>
        <Card variant={CardVariant.Outline} className={STACK}>
          <h3 className={TEXT_HEADING}>{t('sources.upload.title')}</h3>
          <p className={TEXT_MUTED}>{t('sources.upload.hint')}</p>
          <div>
            <AttachmentPicker
              pickerStyle={AttachmentPickerStyle.Choose}
              existingCount={0}
              loading={uploading}
              disabled={indexing}
              onPick={onUpload}
            />
          </div>
        </Card>
        <Card variant={CardVariant.Outline} className={STACK}>
          <h3 className={TEXT_HEADING}>{t('sources.url.title')}</h3>
          <p className={TEXT_MUTED}>{t('sources.url.hint')}</p>
          <SourceUrlForm pending={indexing} disabled={uploading} onIndex={onIndex} />
        </Card>
      </div>
      <ErrorNotice error={error} />
    </Modal>
  )
}
