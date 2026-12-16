import { API_ROUTES } from '@constants/api.constants'

import { postVoid } from './http'

export const resetApp = (): Promise<void> => postVoid(API_ROUTES.reset, {})
