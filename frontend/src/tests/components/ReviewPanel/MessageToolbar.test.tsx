import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

import { MessageToolbar } from '@components/ReviewPanel/MessageToolbar'

import { DETAIL } from '../../helpers/fixtures'
import { renderWithProviders } from '../../helpers/render'

describe('MessageToolbar translation', () => {
  it('translates into the chosen language', async () => {
    const onTranslate = vi.fn()
    renderWithProviders(
      <MessageToolbar
        email={DETAIL.email}
        canReveal={false}
        isRevealed={false}
        isTrashed={false}
        isReplyOpen={false}
        isForwardOpen={false}
        isTranslating={false}
        onReply={vi.fn()}
        onForward={vi.fn()}
        onTranslate={onTranslate}
        onToggleReveal={vi.fn()}
        onDelete={vi.fn()}
      />,
    )
    await userEvent.selectOptions(screen.getByLabelText('Translate to'), 'de')
    await userEvent.click(screen.getByRole('button', { name: /translate/i }))
    expect(onTranslate).toHaveBeenCalledWith('de')
  })
})
