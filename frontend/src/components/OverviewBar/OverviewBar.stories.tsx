import type { Meta, StoryObj } from '@storybook/nextjs-vite'

import { OVERVIEW } from '../../tests/helpers/fixtures'
import { OverviewBar } from './OverviewBar'

const meta = { title: 'Email/OverviewBar', component: OverviewBar } satisfies Meta<
  typeof OverviewBar
>

export default meta
type Story = StoryObj<typeof meta>

export const Loaded: Story = { args: { overview: OVERVIEW } }
export const Loading: Story = { args: { overview: null } }
