import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import storybook from 'eslint-plugin-storybook'
import tseslint from 'typescript-eslint'

const LOCAL_ALIASES =
  'components|constants|contexts|design-system|app-types|hooks|generated|locales|requests|utils'

export default tseslint.config(
  { settings: { localAliases: LOCAL_ALIASES } },
  {
    ignores: ['next-env.d.ts', '.next/**', 'coverage/**', 'storybook-static/**', 'src/generated/**', 'e2e/**', 'playwright.config.ts', 'scripts/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...storybook.configs['flat/recommended'],
  {
    languageOptions: { globals: { ...globals.node, ...globals.browser } },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'no-console': 'error',
      'no-var': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-non-null-assertion': 'error',
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': 'allow-with-description' },
      ],
    },
  },
)
