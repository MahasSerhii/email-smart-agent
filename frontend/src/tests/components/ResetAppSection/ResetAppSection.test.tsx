import { fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ResetAppSection } from '@components/ResetAppSection/ResetAppSection'
import * as requests from '@requests/system.requests'
import * as reload from '@utils/reload-app'

import { isWelcomeDone, markWelcomeDone } from '@utils/welcome-flag'

import { renderWithProviders } from '../../helpers/render'

afterEach(() => vi.restoreAllMocks())

describe('ResetAppSection', () => {
  it('asks first and does nothing when cancelled', () => {
    const reset = vi.spyOn(requests, 'resetApp').mockResolvedValue(undefined)
    renderWithProviders(<ResetAppSection />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset the app' }))
    expect(screen.getByText('Reset the app?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(reset).not.toHaveBeenCalled()
  })

  it('resets and reloads the app after the confirmation', async () => {
    const reset = vi.spyOn(requests, 'resetApp').mockResolvedValue(undefined)
    const reloadApp = vi.spyOn(reload, 'reloadApp').mockImplementation(() => undefined)
    renderWithProviders(<ResetAppSection />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset the app' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete everything' }))
    await waitFor(() => expect(reloadApp).toHaveBeenCalledOnce())
    expect(reset).toHaveBeenCalledOnce()
  })

  it('shows the welcome window again after a reset', async () => {
    markWelcomeDone()
    vi.spyOn(requests, 'resetApp').mockResolvedValue(undefined)
    const reloadApp = vi.spyOn(reload, 'reloadApp').mockImplementation(() => undefined)
    renderWithProviders(<ResetAppSection />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset the app' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete everything' }))
    await waitFor(() => expect(reloadApp).toHaveBeenCalledOnce())
    expect(isWelcomeDone()).toBe(false)
  })

  it('shows the error and does not reload when the reset fails', async () => {
    vi.spyOn(requests, 'resetApp').mockRejectedValue(new Error('boom'))
    const reloadApp = vi.spyOn(reload, 'reloadApp').mockImplementation(() => undefined)
    renderWithProviders(<ResetAppSection />)
    fireEvent.click(screen.getByRole('button', { name: 'Reset the app' }))
    fireEvent.click(screen.getByRole('button', { name: 'Yes, delete everything' }))
    await waitFor(() => expect(screen.getByText(/boom/)).toBeInTheDocument())
    expect(reloadApp).not.toHaveBeenCalled()
  })
})
