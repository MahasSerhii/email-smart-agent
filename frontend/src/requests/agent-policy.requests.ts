import { API_ROUTES } from '@constants/api.constants'
import type { AgentPolicyView } from '@generated/openapi'
import { zAgentPolicyView } from '@generated/openapi/zod.gen'

import { get, put } from './http'

export const fetchAgentPolicy = (signal?: AbortSignal): Promise<AgentPolicyView> =>
  get(API_ROUTES.agentPolicy, zAgentPolicyView, { signal })

export const saveAgentPolicy = (policy: AgentPolicyView): Promise<AgentPolicyView> =>
  put(API_ROUTES.agentPolicy, zAgentPolicyView, policy)
