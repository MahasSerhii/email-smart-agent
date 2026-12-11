'use client'

import { Modal, ModalSize, STACK, STACK_TIGHT, TEXT_BODY } from '@design-system'

import { CONTACT_EMAIL } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import { PRIVACY_SECTION_BODY, PRIVACY_SECTION_TITLE } from '@design-system/styles/privacy.styles'
import { PRIVACY_SECTIONS } from '@app-types/privacy.types'

export type PrivacyDialogProps = {
  open: boolean
  onClose: () => void
}

export const PrivacyDialog = ({ open, onClose }: PrivacyDialogProps) => {
  const { t } = useI18n()
  return (
    <Modal
      open={open}
      title={t('privacy.title')}
      closeLabel={t('privacy.close')}
      size={ModalSize.Lg}
      onClose={onClose}
    >
      <div className={STACK}>
        <p className={TEXT_BODY}>{t('privacy.intro')}</p>
        {Object.entries(PRIVACY_SECTIONS).map(([section, keys]) => (
          <section key={section} className={STACK_TIGHT}>
            <h3 className={PRIVACY_SECTION_TITLE}>{t(keys.title)}</h3>
            <p className={PRIVACY_SECTION_BODY}>{t(keys.body, { email: CONTACT_EMAIL })}</p>
          </section>
        ))}
      </div>
    </Modal>
  )
}
