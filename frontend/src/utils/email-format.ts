import type { Locale } from '@constants/api.enums'

const ELLIPSIS = '…'

export const truncate = (text: string, maxLength: number): string => {
  const flat = text.replace(/\s+/g, ' ').trim()
  return flat.length <= maxLength ? flat : `${flat.slice(0, maxLength - 1).trimEnd()}${ELLIPSIS}`
}

const QUOTE = /^"+|"+$/g

export const formatSender = (sender: string): string => {
  const open = sender.indexOf('<')
  const close = sender.indexOf('>', open)
  if (open < 0 || close < 0) return sender.trim()
  const name = sender.slice(0, open).trim().replace(QUOTE, '').trim()
  return name || sender.slice(open + 1, close).trim()
}

export const formatDateTime = (iso: string, locale: Locale): string => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

const INITIALS_MAX = 2

export const senderInitials = (sender: string): string => {
  const letters = formatSender(sender)
    .split(/[\s@.]+/)
    .filter(Boolean)
    .slice(0, INITIALS_MAX)
    .map((word) => word.charAt(0).toUpperCase())
    .join('')
  return letters || '?'
}

export const senderAddress = (sender: string): string => {
  const open = sender.indexOf('<')
  const close = sender.indexOf('>', open)
  return open < 0 || close < 0 ? sender.trim() : sender.slice(open + 1, close).trim()
}
