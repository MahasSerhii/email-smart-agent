import { WELCOME_STORAGE_KEY } from '@constants/app.constants'

const DONE = '1'

let fallbackDone = false

export const isWelcomeDone = (): boolean => {
  try {
    return window.localStorage.getItem(WELCOME_STORAGE_KEY) === DONE
  } catch {
    return fallbackDone
  }
}

export const markWelcomeDone = (): void => {
  try {
    window.localStorage.setItem(WELCOME_STORAGE_KEY, DONE)
  } catch {
    fallbackDone = true
  }
}

export const clearWelcomeDone = (): void => {
  fallbackDone = false
  try {
    window.localStorage.removeItem(WELCOME_STORAGE_KEY)
  } catch {
    return
  }
}
