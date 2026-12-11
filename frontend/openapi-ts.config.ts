import { defineConfig } from '@hey-api/openapi-ts'

export default defineConfig({
  input: '../backend/openapi.json',
  output: { path: 'src/generated/openapi', clean: true, postProcess: ['prettier'] },
  plugins: ['@hey-api/typescript', 'zod'],
})
