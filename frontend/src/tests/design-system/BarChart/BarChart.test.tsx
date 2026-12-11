import { render, screen } from '@testing-library/react'

import { BarChart, BarDirection, BarTone } from '@design-system'

const ITEMS = [
  {
    label: 'big-model',
    caption: 'Answers',
    segments: [
      { value: 300, tone: BarTone.Primary, title: '300 in' },
      { value: 100, tone: BarTone.Accent, title: '100 out' },
    ],
  },
  {
    label: 'small-model',
    caption: 'Embeddings',
    segments: [{ value: 100, tone: BarTone.Primary }],
  },
]

describe('BarChart', () => {
  it('lists every row with its label and caption', () => {
    render(<BarChart items={ITEMS} ariaLabel="By model" direction={BarDirection.Rows} />)
    expect(screen.getByRole('img', { name: 'By model' })).toBeInTheDocument()
    expect(screen.getByText('big-model')).toBeInTheDocument()
    expect(screen.getByText('Embeddings')).toBeInTheDocument()
  })

  it('scales rows against the largest total', () => {
    const { container } = render(
      <BarChart items={ITEMS} ariaLabel="By model" direction={BarDirection.Rows} />,
    )
    const widths = [...container.querySelectorAll('li')].map((row) => {
      const bars = [...row.querySelectorAll('rect')].slice(1)
      return bars.reduce((sum, bar) => sum + Number(bar.getAttribute('width')), 0)
    })
    expect(widths).toEqual([100, 25])
  })

  it('draws columns with labels and segment titles', () => {
    const { container } = render(<BarChart items={ITEMS} ariaLabel="Per day" />)
    expect(screen.getByText('small-model')).toBeInTheDocument()
    expect(screen.getAllByText('300 in').length).toBeGreaterThan(0)
    expect(container.querySelectorAll('rect')).toHaveLength(3)
  })

  it('shows an empty chart without breaking when every value is zero', () => {
    render(
      <BarChart
        items={[{ label: 'today', segments: [{ value: 0, tone: BarTone.Primary }] }]}
        ariaLabel="Per day"
      />,
    )
    expect(screen.getByText('today')).toBeInTheDocument()
  })
})
