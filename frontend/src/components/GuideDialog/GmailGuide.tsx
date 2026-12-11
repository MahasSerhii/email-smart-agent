import { STACK_TIGHT } from '@design-system'
import {
  GUIDE_CODE,
  GUIDE_DETAILS,
  GUIDE_DETAILS_BODY,
  GUIDE_DETAILS_SUMMARY,
  GUIDE_STEP_BODY,
  GUIDE_STEP_TITLE,
} from '@design-system/styles/guide.styles'

import { useI18n } from '@contexts/I18nContext'
import {
  GMAIL_APP_PASSWORDS_URL,
  GMAIL_ENV_LINES,
  GMAIL_IMAP_SETTINGS_URL,
  RESTART_COMMAND,
  SECRETS_KEY_COMMAND,
} from '@constants/guide.constants'
import { GMAIL_STEPS } from '@app-types/guide.types'

const Commands = ({ lines }: { lines: string[] }) => (
  <pre className={GUIDE_CODE}>
    <code>{lines.join('\n')}</code>
  </pre>
)

const ExternalLink = ({ href, label }: { href: string; label: string }) => (
  <a href={href} target="_blank" rel="noreferrer" className="underline">
    {label}
  </a>
)

export const GmailGuide = () => {
  const { t } = useI18n()
  return (
    <details className={GUIDE_DETAILS}>
      <summary className={GUIDE_DETAILS_SUMMARY}>{t('guide.gmail.title')}</summary>
      <div className={GUIDE_DETAILS_BODY}>
        <p className={GUIDE_STEP_BODY}>{t('guide.gmail.intro')}</p>
        <ol className={`${STACK_TIGHT} list-decimal pl-5`}>
          {GMAIL_STEPS.map((step) => (
            <li key={step} className={GUIDE_STEP_BODY}>
              {t(step)}
            </li>
          ))}
        </ol>
        <div className={STACK_TIGHT}>
          <h4 className={GUIDE_STEP_TITLE}>{t('guide.gmail.links')}</h4>
          <p className={GUIDE_STEP_BODY}>
            <ExternalLink href={GMAIL_APP_PASSWORDS_URL} label={t('guide.gmail.linkPasswords')} />
            {' · '}
            <ExternalLink href={GMAIL_IMAP_SETTINGS_URL} label={t('guide.gmail.linkImap')} />
          </p>
        </div>
        <div className={STACK_TIGHT}>
          <h4 className={GUIDE_STEP_TITLE}>{t('guide.gmail.keyTitle')}</h4>
          <Commands lines={[SECRETS_KEY_COMMAND]} />
          <h4 className={GUIDE_STEP_TITLE}>{t('guide.gmail.envTitle')}</h4>
          <Commands lines={GMAIL_ENV_LINES} />
          <h4 className={GUIDE_STEP_TITLE}>{t('guide.gmail.restartTitle')}</h4>
          <Commands lines={[RESTART_COMMAND]} />
        </div>
        <p className={GUIDE_STEP_BODY}>{t('guide.gmail.warning')}</p>
      </div>
    </details>
  )
}
