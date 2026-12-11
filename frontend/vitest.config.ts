import path from 'node:path'

import { defineConfig } from 'vitest/config'

const alias = (folder: string) => path.resolve(__dirname, `src/${folder}`)

export default defineConfig({
  resolve: {
    alias: {
      '@components': alias('components'),
      '@constants': alias('constants'),
      '@contexts': alias('contexts'),
      '@design-system': alias('design-system'),
      '@app-types': alias('types'),
      '@generated': alias('generated'),
      '@hooks': alias('hooks'),
      '@locales': alias('locales'),
      '@requests': alias('requests'),
      '@utils': alias('utils'),
    },
  },
  esbuild: { jsx: 'automatic' },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./vitest.setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
  },
})
