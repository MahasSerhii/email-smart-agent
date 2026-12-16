import { API_ROUTES } from '@constants/api.constants'
import type { BadgeKey } from '@constants/api.enums'
import type { BadgeSettingsView } from '@generated/openapi'
import { zBadgeSettingsView } from '@generated/openapi/zod.gen'

import { get, put } from './http'

export const fetchBadgeSettings = (signal?: AbortSignal): Promise<BadgeSettingsView> =>
  get(API_ROUTES.badgeSettings, zBadgeSettingsView, { signal })

export const saveBadgeSettings = (hidden: readonly BadgeKey[]): Promise<BadgeSettingsView> =>
  put(API_ROUTES.badgeSettings, zBadgeSettingsView, { hidden })
