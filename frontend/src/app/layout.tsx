import type { ReactNode } from 'react'

import type { Metadata, Viewport } from 'next'
import { GeistMono } from 'geist/font/mono'
import { GeistSans } from 'geist/font/sans'

import { I18nProvider } from '@contexts/I18nContext'
import { MailActivityProvider } from '@contexts/MailActivityContext'
import { ToastProvider } from '@contexts/ToastContext'

import './globals.css'

// @std-exception STD-51 — Next.js reads `metadata` by convention, it is never imported
export const metadata: Metadata = {
  title: 'Email reply agent',
  description:
    'An agent reads an email, checks facts with allowlisted tools and drafts a reply for a person to approve.',
}

// @std-exception STD-51 — Next.js reads `viewport` by convention, it is never imported
export const viewport: Viewport = { themeColor: '#04062e' }

const RootLayout = ({ children }: { children: ReactNode }) => (
  <html
    lang="en"
    className={`${GeistSans.variable} ${GeistMono.variable}`}
    suppressHydrationWarning
  >
    <body>
      <I18nProvider>
        <ToastProvider>
          <MailActivityProvider>{children}</MailActivityProvider>
        </ToastProvider>
      </I18nProvider>
    </body>
  </html>
)

export default RootLayout
