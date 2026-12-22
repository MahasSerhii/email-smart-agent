import { act, renderHook, screen } from '@testing-library/react'
import type { ReactNode } from 'react'

import { AlertVariant, useToast } from '@design-system'
import { useClearErrorsOnRecovery } from '@hooks/useClearErrorsOnRecovery'

import { ToastWrapper } from '../helpers/toast-wrapper'

const useBoth = (hasError: boolean) => {
  useClearErrorsOnRecovery(hasError)
  return useToast()
}

describe('useClearErrorsOnRecovery', () => {
  it('removes the error toast once the error is gone', () => {
    const { result, rerender } = renderHook(({ failed }) => useBoth(failed), {
      wrapper: ToastWrapper as (props: { children: ReactNode }) => ReactNode,
      initialProps: { failed: true },
    })
    act(() => result.current.show('Network error', { variant: AlertVariant.Danger }))
    expect(screen.getByText('Network error')).toBeInTheDocument()
    rerender({ failed: false })
    expect(screen.queryByText('Network error')).not.toBeInTheDocument()
  })

  it('leaves toasts alone when there was no error', () => {
    const { result } = renderHook(() => useBoth(false), {
      wrapper: ToastWrapper as (props: { children: ReactNode }) => ReactNode,
    })
    act(() => result.current.show('Saved', { variant: AlertVariant.Danger }))
    expect(screen.getByText('Saved')).toBeInTheDocument()
  })
})
