'use client'

import { useCallback, useState } from 'react'

import { Button, ButtonLink, ButtonSize, ButtonVariant } from '@design-system'

import { PrivacyDialog } from '@components/PrivacyDialog/PrivacyDialog'
import {
  AUTHOR_NAME,
  AUTHOR_SITE_LABEL,
  AUTHOR_SITE_URL,
  COPYRIGHT_YEAR,
} from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import { FOOTER, FOOTER_LINE, FOOTER_LINK } from '@design-system/styles/app.styles'

export const SiteFooter = () => {
  const { t } = useI18n()
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false)
  const openPrivacy = useCallback(() => setIsPrivacyOpen(true), [])
  const closePrivacy = useCallback(() => setIsPrivacyOpen(false), [])
  return (
    <footer className={FOOTER}>
      <p className={`${FOOTER_LINE} w-full text-center`}>{t('footer.modelNote')}</p>
      <p className={FOOTER_LINE}>
        {t('footer.copyright', { year: COPYRIGHT_YEAR, name: AUTHOR_NAME })}
      </p>
      <ButtonLink
        href={AUTHOR_SITE_URL}
        external
        variant={ButtonVariant.Link}
        size={ButtonSize.Inline}
        className={FOOTER_LINK}
      >
        {AUTHOR_SITE_LABEL}
      </ButtonLink>
      <Button
        variant={ButtonVariant.Link}
        size={ButtonSize.Inline}
        className={FOOTER_LINK}
        onClick={openPrivacy}
      >
        {t('privacy.link')}
      </Button>
      <PrivacyDialog open={isPrivacyOpen} onClose={closePrivacy} />
    </footer>
  )
}
