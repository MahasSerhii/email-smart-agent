import { screen } from '@testing-library/react'

import { RunTimeline } from '@components/ReviewPanel/RunTimeline'

import { STEPS, TOOL_STEP } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

describe('RunTimeline', () => {
  it('lists the model and tool steps in order with their details', () => {
    renderWithProviders(<RunTimeline steps={STEPS} />)
    const items = screen.getAllByRole('listitem')
    expect(items).toHaveLength(2)
    expect(items[0]).toHaveTextContent('Read and classify the email')
    expect(items[0]).toHaveTextContent('Model call, 120 tokens, 14 ms')
    expect(items[1]).toHaveTextContent('Look up the order')
    expect(items[1]).toHaveTextContent('orderId: ORD-1001')
    expect(items[1]).toHaveTextContent('status: shipped')
  })

  it('marks a blocked tool call', () => {
    renderWithProviders(
      <RunTimeline
        steps={[{ ...TOOL_STEP, name: 'delete_all_emails', status: 'blocked', output: {} }]}
      />,
    )
    expect(screen.getByText('Blocked')).toBeInTheDocument()
    expect(screen.getByText('delete_all_emails')).toBeInTheDocument()
  })
})
