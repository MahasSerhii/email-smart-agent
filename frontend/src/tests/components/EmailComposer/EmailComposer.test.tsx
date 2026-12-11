import { fireEvent, screen, waitFor } from '@testing-library/react'

import { EmailComposer } from '@components/EmailComposer/EmailComposer'
import type { useInboxActions } from '@hooks/useInboxActions'

import { INSTRUCTIONS, MAILBOXES, META, TONES } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

const action = () => ({
  run: vi.fn().mockResolvedValue(undefined),
  isPending: false,
  error: null,
  clearError: vi.fn(),
})

const makeActions = () => {
  const actions = {
    submit: action(),
    upload: action(),
    demo: action(),
    remove: action(),
    trash: action(),
    restore: action(),
    emptyTrash: action(),
    flag: action(),
    error: null,
  }
  return actions as unknown as ReturnType<typeof useInboxActions> & typeof actions
}

const setup = () => {
  const actions = makeActions()
  renderWithProviders(
    <EmailComposer
      meta={META}
      actions={actions}
      mailboxes={MAILBOXES}
      tones={TONES}
      instructions={INSTRUCTIONS}
    />,
  )
  return actions
}

describe('EmailComposer', () => {
  it('cannot submit an empty email', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Draft a reply' })).toBeDisabled()
  })

  it('submits the pasted email with the tone, mailbox and instruction', async () => {
    const actions = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Paste a raw email' }))
    fireEvent.change(screen.getByLabelText('Email to answer'), { target: { value: 'Hello' } })
    fireEvent.change(screen.getByLabelText('Tone of the reply'), { target: { value: 'tone-2' } })
    fireEvent.change(screen.getByLabelText('Mailbox'), { target: { value: 'mailbox-1' } })
    fireEvent.change(screen.getByLabelText(/Instruction for the agent/), {
      target: { value: ' offer a refund ' },
    })
    fireEvent.change(screen.getByLabelText(/Reference pages/), {
      target: { value: ' https://shop.example.com/returns \n\nhttps://shop.example.com/faq ' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Draft a reply' }))
    await waitFor(() =>
      expect(actions.submit.run).toHaveBeenCalledWith(
        {
          raw: 'Hello',
          files: [],
          toneId: 'tone-2',
          instruction: 'offer a refund',
          referenceUrls: ['https://shop.example.com/returns', 'https://shop.example.com/faq'],
          mailboxId: 'mailbox-1',
        },
        expect.any(Function),
      ),
    )
  })

  it('builds a raw email from the new email form', async () => {
    const actions = setup()
    fireEvent.change(screen.getByLabelText('From'), { target: { value: 'ann@example.com' } })
    fireEvent.change(screen.getByLabelText('Subject'), { target: { value: 'Hi' } })
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'Where is it?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Draft a reply' }))
    await waitFor(() =>
      expect(actions.submit.run).toHaveBeenCalledWith(
        expect.objectContaining({ raw: 'From: ann@example.com\nSubject: Hi\n\nWhere is it?' }),
        expect.any(Function),
      ),
    )
  })

  it('refuses an email longer than the server limit', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Paste a raw email' }))
    fireEvent.change(screen.getByLabelText('Email to answer'), {
      target: { value: 'x'.repeat(META.maxEmailChars + 1) },
    })
    expect(screen.getByText('This text is too long.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Draft a reply' })).toBeDisabled()
  })

  it('loads the demo emails', async () => {
    const actions = setup()
    fireEvent.click(screen.getByRole('button', { name: 'Load 8 demo emails' }))
    await waitFor(() => expect(actions.demo.run).toHaveBeenCalledTimes(1))
  })

  it('uploads an .eml file and rejects other files', async () => {
    const actions = setup()
    const input = screen.getByLabelText('Upload .eml')
    fireEvent.change(input, { target: { files: [new File(['x'], 'notes.txt')] } })
    expect(await screen.findByText('Choose a file that ends with .eml.')).toBeInTheDocument()
    expect(actions.upload.run).not.toHaveBeenCalled()
    fireEvent.change(input, { target: { files: [new File(['x'], 'mail.eml')] } })
    await waitFor(() => expect(actions.upload.run).toHaveBeenCalledTimes(1))
    expect(actions.upload.run.mock.calls[0]?.[1]).toEqual({
      toneId: null,
      instruction: null,
      referenceUrls: [],
      mailboxId: null,
    })
  })

  it('blocks sending when more than three addresses are typed', () => {
    setup()
    fireEvent.click(screen.getByRole('button', { name: 'Paste a raw email' }))
    fireEvent.change(screen.getByLabelText('Email to answer'), { target: { value: 'Hello' } })
    fireEvent.change(screen.getByLabelText(/Reference pages/), {
      target: { value: 'https://a.com\nhttps://b.com\nhttps://c.com\nhttps://d.com' },
    })
    expect(screen.getByText('Use at most 3 addresses.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Draft a reply' })).toBeDisabled()
  })
})
