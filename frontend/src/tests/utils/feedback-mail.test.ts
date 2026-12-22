import { FEEDBACK_EMAIL } from '@constants/app.constants'

import { buildFeedbackMailto } from '@utils/feedback-mail'

const parts = (link: string) => {
  const url = new URL(link)
  return {
    to: url.pathname,
    subject: url.searchParams.get('subject'),
    body: url.searchParams.get('body'),
  }
}

describe('buildFeedbackMailto', () => {
  it('addresses the author and carries the rating and comment', () => {
    const { to, subject, body } = parts(
      buildFeedbackMailto({
        rating: 4,
        comment: 'Fast & clear\nWould add dark mode',
      }),
    )
    expect(to).toBe(FEEDBACK_EMAIL)
    expect(subject).toMatch(/feedback/)
    expect(body).toContain('Rating: 4/5')
    expect(body).toContain('Fast & clear\nWould add dark mode')
  })

  it('leaves out what was not given', () => {
    const { body } = parts(buildFeedbackMailto({ comment: 'Only words' }))
    expect(body).toBe('Only words')
  })
})
