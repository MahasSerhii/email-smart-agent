import type { MessageKey } from '@locales'

export interface GuideStep {
  title: MessageKey
  body: MessageKey
}

export const GUIDE_STEPS: GuideStep[] = [
  { title: 'guide.step1.title', body: 'guide.step1.body' },
  { title: 'guide.step2.title', body: 'guide.step2.body' },
  { title: 'guide.step3.title', body: 'guide.step3.body' },
  { title: 'guide.step4.title', body: 'guide.step4.body' },
  { title: 'guide.step5.title', body: 'guide.step5.body' },
]

export const GMAIL_STEPS: MessageKey[] = [
  'guide.gmail.step1',
  'guide.gmail.step2',
  'guide.gmail.step3',
  'guide.gmail.step4',
  'guide.gmail.step5',
]
