import { SESSION_STORAGE_KEY } from '@constants/app.constants'

let fallbackId: string | null = null

const readStored = (): string | null => {
  try {
    return window.localStorage.getItem(SESSION_STORAGE_KEY)
  } catch {
    return null
  }
}

const store = (id: string): void => {
  try {
    window.localStorage.setItem(SESSION_STORAGE_KEY, id)
  } catch {
    fallbackId = id
  }
}

export const getSessionId = (): string => {
  const existing = readStored() ?? fallbackId
  if (existing) return existing
  const created = crypto.randomUUID()
  store(created)
  return created
}
