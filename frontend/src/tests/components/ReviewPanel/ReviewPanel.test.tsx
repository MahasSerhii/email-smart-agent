import { fireEvent, screen, waitFor, within } from '@testing-library/react'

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
    save: vi.fn().mockResolvedValue(undefined),
    error: null,
  }) as unknown as ReturnType<typeof useDraftReview>

const onBack = vi.fn()

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn()
})

const show = (detail: EmailDetail, review = makeReview(), labels = LABELS) => {
  renderWithProviders(
    <ReviewPanel
      detail={detail}
      meta={META}
      review={review}
      actions={makeActions()}
      labels={labels}
      tones={TONES}
      instructions={INSTRUCTIONS}
      onChanged={vi.fn().mockResolvedValue(undefined)}
      onBack={onBack}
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

  it('opens what the agent did when it handed the email to a person', () => {
    show({
      ...DETAIL,
      draft: null,
      email: { ...DETAIL.email, runStatus: 'escalated', draftStatus: null },
      run: { ...RUN, status: 'escalated', error: 'Ignored.' },
    })
    expect(screen.getByText('What the agent did').closest('details')).toHaveAttribute('open')
  })

  it('warns about a suspected prompt injection', () => {
    show({ ...DETAIL, email: { ...DETAIL.email, injectionSuspected: true } })
    expect(screen.getByText(/instructions aimed at the assistant/)).toBeInTheDocument()
  })

  it('shows a reviewed draft read-only', () => {
    show({
      ...DETAIL,
      draft: { ...DRAFT, status: 'approved' },
      email: { ...DETAIL.email, draftStatus: 'approved' },
    })
    expect(screen.queryByRole('textbox', { name: /Draft for/ })).not.toBeInTheDocument()
    expect(screen.getByText(DRAFT.body)).toBeInTheDocument()
  })

  it.each([
    ['sent', 'manual', /^Sent$/],
    ['failed', 'auto', /Not sent/],
  ] as const)('shows the real delivery result as a reply message (%s)', (status, origin, text) => {
    show({
      ...DETAIL,
      draft: { ...DRAFT, status: 'approved' },
      email: { ...DETAIL.email, draftStatus: 'approved' },
      outbox: {
        id: '6f8fad5b-d9cb-469f-a165-70867728950e',
        toAddress: 'jana@example.cz',
        subject: 'Re: App',
        body: 'Hello Jana',
        createdAt: '2026-12-13T10:00:00Z',
        sendAt: null,
        sentAt: null,
        status,
        origin,
      },
    })
    expect(screen.getByText(text)).toBeInTheDocument()
    expect(screen.getByText(origin === 'auto' ? 'Agent' : 'Manual')).toBeInTheDocument()
    expect(screen.getByText('Hello Jana')).toBeInTheDocument()
  })

  it('shows a Stop button and the countdown while the reply waits', () => {
    show({
      ...DETAIL,
      draft: { ...DRAFT, status: 'approved' },
      email: { ...DETAIL.email, draftStatus: 'approved' },
      outbox: {
        id: '6f8fad5b-d9cb-469f-a165-70867728950e',
        toAddress: 'jana@example.cz',
        subject: 'Re: App',
        body: 'Hello Jana',
        createdAt: '2026-12-13T10:00:00Z',
        sendAt: new Date(Date.now() + 5000).toISOString(),
        sentAt: null,
        status: 'queued',
        origin: 'manual',
      },
    })
    expect(screen.getByText(/Sending in \d s/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument()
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
    expect(screen.queryByLabelText('Tone of the reply')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Reply' }))
    expect(screen.queryByLabelText('Tone of the reply')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Generate with AI' }))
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

  it('goes back to the list from the header', () => {
    show(DETAIL)
    fireEvent.click(screen.getByRole('button', { name: 'Back to the list' }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it('shows the sender with initials and the address in the header', () => {
    show({ ...DETAIL, email: { ...DETAIL.email, sender: 'Jitka Povolná <jitka@example.com>' } })
    expect(screen.getByText('JP')).toBeInTheDocument()
    expect(screen.getAllByText(/jitka@example.com/).length).toBeGreaterThan(0)
  })

  it('keeps the agent steps in a collapsed section', () => {
    show(DETAIL)
    const summary = screen.getByText('What the agent did')
    expect(summary.closest('details')).not.toHaveAttribute('open')
  })

  it('hides the message and attachment text until the original toggle is on', () => {
    const attachment = {
      id: 'att-1',
      filename: 'note.txt',
      kind: 'text',
      sizeBytes: 12,
      preview: 'secret preview',
    }
    show({
      ...DETAIL,
      email: { ...DETAIL.email, body: '<svg onload="x()"></svg>' },
      attachments: [attachment] as unknown as EmailDetail['attachments'],
    })
    expect(screen.queryByText('<svg onload="x()"></svg>')).not.toBeInTheDocument()
    expect(screen.queryByText('secret preview')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('switch', { name: 'View original' }))
    expect(screen.getByText('<svg onload="x()"></svg>')).toBeInTheDocument()
    expect(screen.getByText('secret preview')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('switch', { name: 'View original' }))
    expect(screen.queryByText('secret preview')).not.toBeInTheDocument()
  })

  it('has no original toggle for a plain message', () => {
    show(DETAIL)
    expect(screen.queryByRole('switch', { name: 'View original' })).not.toBeInTheDocument()
  })

  it('moves the email to the trash from the message toolbar', async () => {
    const actions = makeActions()
    renderWithProviders(
      <ReviewPanel
        detail={DETAIL}
        meta={META}
        review={makeReview()}
        actions={actions}
        labels={LABELS}
        tones={TONES}
        instructions={INSTRUCTIONS}
        onChanged={vi.fn().mockResolvedValue(undefined)}
        onBack={onBack}
      />,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Move to deleted' }))
    expect(actions.trash.run).not.toHaveBeenCalled()
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Move to deleted' }))
    await waitFor(() => expect(actions.trash.run).toHaveBeenCalledWith(DETAIL.email.id))
  })

  it('changes the thread status', async () => {
    const actions = makeActions()
    renderWithProviders(
      <ReviewPanel
        detail={DETAIL}
        meta={META}
        review={makeReview()}
        actions={actions}
        labels={LABELS}
        tones={TONES}
        instructions={INSTRUCTIONS}
        onChanged={vi.fn().mockResolvedValue(undefined)}
        onBack={onBack}
      />,
    )
    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'approved' } })
    await waitFor(() =>
      expect(actions.flag.run).toHaveBeenCalledWith(DETAIL.email.id, { status: 'approved' }),
    )
  })

  it('copies the message as text', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    show(DETAIL)
    fireEvent.click(screen.getByRole('button', { name: 'Copy as text' }))
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1))
    expect(String(writeText.mock.calls[0]?.[0])).toContain(DETAIL.email.subject)
  })

  it('opens the forward composer under the message and hides the forward button', () => {
    show(DETAIL)
    fireEvent.click(screen.getByRole('button', { name: 'Forward' }))
    expect(screen.getByLabelText('To')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Forward' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
    expect(screen.queryByLabelText('To')).not.toBeInTheDocument()
  })

  it('puts the action buttons after the message text', () => {
    show(DETAIL)
    const body = screen.getByText(DETAIL.email.body)
    const reply = screen.getByRole('button', { name: 'Reply' })
    expect(body.compareDocumentPosition(reply) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('leaves out the labels box when there are no labels, so no empty card is left', () => {
    show(DETAIL, makeReview(), [])
    expect(document.querySelectorAll('aside > div')).toHaveLength(1)
  })

  it('shows the labels box when labels exist', () => {
    show(DETAIL)
    expect(document.querySelectorAll('aside > div')).toHaveLength(2)
  })
})
