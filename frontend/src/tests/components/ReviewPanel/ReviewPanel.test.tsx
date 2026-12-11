import { fireEvent, screen, waitFor } from '@testing-library/react'

import { ReviewPanel } from '@components/ReviewPanel/ReviewPanel'
import type { EmailDetail } from '@generated/openapi'
import type { useDraftReview } from '@hooks/useDraftReview'
import type { useInboxActions } from '@hooks/useInboxActions'

import { DETAIL, DRAFT, INSTRUCTIONS, LABELS, META, RUN, TONES } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

const action = () => ({
  run: vi.fn().mockResolvedValue(undefined),
  isPending: false,
  error: null,
  clearError: vi.fn(),
})

const makeActions = () =>
  ({
    flag: action(),
    trash: action(),
    restore: action(),
  }) as unknown as ReturnType<typeof useInboxActions>

const makeReview = () =>
  ({
    approve: action(),
    reject: action(),
    rerun: action(),
    error: null,
  }) as unknown as ReturnType<typeof useDraftReview>

const show = (detail: EmailDetail, review = makeReview()) => {
  renderWithProviders(
    <ReviewPanel
      detail={detail}
      meta={META}
      review={review}
      actions={makeActions()}
      labels={LABELS}
      tones={TONES}
      instructions={INSTRUCTIONS}
      onChanged={vi.fn().mockResolvedValue(undefined)}
    />,
  )
  return review
}

describe('ReviewPanel', () => {
  it('shows the email, what the agent did and an editable draft', () => {
    show(DETAIL)
    expect(screen.getByRole('heading', { name: DETAIL.email.subject })).toBeInTheDocument()
    expect(screen.getByText('Hello, where is my order ORD-1001?')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'What the agent did' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: /Draft for/ })).toHaveValue(DRAFT.body)
  })

  it('approves through the review actions', async () => {
    const review = show(DETAIL)
    fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
    await waitFor(() => expect(review.approve.run).toHaveBeenCalledWith(null))
  })

  it('explains an escalation and shows no draft', () => {
    show({
      ...DETAIL,
      draft: null,
      email: { ...DETAIL.email, runStatus: 'escalated', draftStatus: null },
      run: { ...RUN, status: 'escalated', error: 'Legal emails always go to a person.' },
    })
    expect(screen.getByText('The agent handed this email to a person')).toBeInTheDocument()
    expect(screen.getByText('Legal emails always go to a person.')).toBeInTheDocument()
    expect(screen.queryByRole('textbox', { name: /Draft for/ })).not.toBeInTheDocument()
  })

  it('warns about a suspected prompt injection', () => {
    show({ ...DETAIL, email: { ...DETAIL.email, injectionSuspected: true } })
    expect(screen.getByText(/instructions aimed at the assistant/)).toBeInTheDocument()
  })

  it('shows a reviewed draft read-only with the outbox notice', () => {
    show({
      ...DETAIL,
      draft: { ...DRAFT, status: 'approved' },
      email: { ...DETAIL.email, draftStatus: 'approved' },
    })
    expect(screen.queryByRole('textbox', { name: /Draft for/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Saved to the outbox/)).toBeInTheDocument()
  })

  it('shows progress and hides the rerun form while the agent works', () => {
    show({
      ...DETAIL,
      draft: null,
      email: { ...DETAIL.email, runStatus: 'running' },
      run: { ...RUN, status: 'running' },
    })
    expect(screen.getAllByText('The agent is working on this email...').length).toBeGreaterThan(0)
    expect(screen.queryByRole('button', { name: 'Generate reply' })).not.toBeInTheDocument()
  })

  it('runs the agent again with the chosen tone', async () => {
    const review = show(DETAIL)
    fireEvent.change(screen.getByLabelText('Tone of the reply'), { target: { value: 'tone-1' } })
    fireEvent.click(screen.getByRole('button', { name: 'Generate reply' }))
    await waitFor(() =>
      expect(review.rerun.run).toHaveBeenCalledWith({
        toneId: 'tone-1',
        instruction: null,
        referenceUrls: [],
      }),
    )
  })
})
