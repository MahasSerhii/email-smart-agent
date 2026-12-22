'use client'

import { useCallback, useState } from 'react'

import {
  Button,
  ButtonLink,
  ButtonSize,
  ButtonVariant,
  CalendarIcon,
  ChartIcon,
  InfoIcon,
  ROW,
  ROW_BETWEEN_WRAP,
  SlidersIcon,
  TEXT_PAGE_TITLE,
} from '@design-system'
import { HEADER_STACK } from '@design-system/styles/layout.styles'

import { AutoReplyToggle } from '@components/AutoReplyToggle/AutoReplyToggle'
import { MailActivity } from '@components/MailActivity/MailActivity'
import { ConnectedAccount } from '@components/ConnectedAccount/ConnectedAccount'
import { GuideDialog } from '@components/GuideDialog/GuideDialog'
import { LanguageSwitch } from '@components/LanguageSwitch/LanguageSwitch'
import { ManageDialog, type ManageDialogProps } from '@components/ManageDialog/ManageDialog'
import { UsageDialog } from '@components/UsageDialog/UsageDialog'
import { BOOK_MEETING_URL } from '@constants/app.constants'
import { useI18n } from '@contexts/I18nContext'
import type { MailboxView } from '@generated/openapi'

export type HomeHeaderProps = {
  mailboxes: MailboxView[]
  sendingEnabled: boolean
  backendUp: boolean
  onFetched: () => Promise<void>
  manage: Omit<ManageDialogProps, 'open' | 'onClose'>
}

export const HomeHeader = ({
  mailboxes,
  sendingEnabled,
  backendUp,
  onFetched,
  manage,
}: HomeHeaderProps) => {
  const { t } = useI18n()
  const [isUsageOpen, setIsUsageOpen] = useState(false)
  const [isManageOpen, setIsManageOpen] = useState(false)
  const [isGuideOpen, setIsGuideOpen] = useState(false)
  const openGuide = useCallback(() => setIsGuideOpen(true), [])
  const closeGuide = useCallback(() => setIsGuideOpen(false), [])
  const openManage = useCallback(() => setIsManageOpen(true), [])
  const closeManage = useCallback(() => setIsManageOpen(false), [])
  const openUsage = useCallback(() => setIsUsageOpen(true), [])
  const closeUsage = useCallback(() => setIsUsageOpen(false), [])
  return (
    <header className={HEADER_STACK}>
      <div className={ROW_BETWEEN_WRAP}>
        <h1 className={TEXT_PAGE_TITLE}>{t('app.title')}</h1>
        <div className={`${ROW} flex-wrap justify-end`}>
          <MailActivity
            mailboxes={mailboxes}
            sendingEnabled={sendingEnabled}
            onFetched={onFetched}
          />
          <AutoReplyToggle offline={!backendUp} />
          <ConnectedAccount mailboxes={mailboxes} offline={!backendUp} />
        </div>
      </div>
      <div className={`${ROW} ml-auto flex-wrap justify-end`}>
        <ButtonLink
          href={BOOK_MEETING_URL}
          external
          variant={ButtonVariant.Primary}
          size={ButtonSize.Sm}
        >
          <CalendarIcon className="size-4" />
          {t('header.bookMeeting')}
        </ButtonLink>
        <Button variant={ButtonVariant.Outline} size={ButtonSize.Sm} onClick={openGuide}>
          <InfoIcon className="size-4" />
          {t('header.guide')}
        </Button>
        <Button variant={ButtonVariant.Outline} size={ButtonSize.Sm} onClick={openManage}>
          <SlidersIcon className="size-4" />
          {t('manage.link')}
        </Button>
        <Button variant={ButtonVariant.Outline} size={ButtonSize.Sm} onClick={openUsage}>
          <ChartIcon className="size-4" />
          {t('usage.link')}
        </Button>
        <LanguageSwitch />
        <ManageDialog {...manage} open={isManageOpen} onClose={closeManage} />
        <GuideDialog open={isGuideOpen} onClose={closeGuide} />
        <UsageDialog open={isUsageOpen} onClose={closeUsage} />
      </div>
    </header>
  )
}
