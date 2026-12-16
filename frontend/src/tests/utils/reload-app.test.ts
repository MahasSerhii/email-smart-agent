import { afterEach, describe, expect, it, vi } from 'vitest'

import { reloadApp } from '@utils/reload-app'

afterEach(() => vi.unstubAllGlobals())

describe('reloadApp', () => {
  it('reloads the page', () => {
    const reload = vi.fn()
    vi.stubGlobal('location', { reload })
    reloadApp()
    expect(reload).toHaveBeenCalledOnce()
  })
})
