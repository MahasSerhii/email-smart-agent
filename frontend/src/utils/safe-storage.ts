export const orElse = <T>(fallback: T, action: () => T): T => {
  try {
    return action()
  } catch {
    return fallback
  }
}
