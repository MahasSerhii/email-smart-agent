const ADDRESS = /^[^@\s<>]+@[^@\s<>]+\.[^@\s<>]+$/

export const isValidAddress = (value: string): boolean => ADDRESS.test(value.trim())
