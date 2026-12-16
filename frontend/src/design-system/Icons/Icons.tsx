import type { SVGProps } from 'react'

const ICON_SIZE = 20
const VIEW_BOX = '0 0 24 24'

const createIcon = (paths: string[]) => {
  const Icon = (props: SVGProps<SVGSVGElement>) => (
    <svg
      width={ICON_SIZE}
      height={ICON_SIZE}
      viewBox={VIEW_BOX}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
  return Icon
}

export const MicIcon = createIcon([
  'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z',
  'M19 10v2a7 7 0 0 1-14 0v-2',
  'M12 19v3',
])
export const StopIcon = createIcon(['M6 6h12v12H6z'])
export const TrashIcon = createIcon(['M3 6h18', 'M8 6V4h8v2', 'M19 6l-1 14H6L5 6'])
export const UploadIcon = createIcon(['M12 16V4', 'M7 9l5-5 5 5', 'M4 20h16'])
export const GlobeIcon = createIcon([
  'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  'M3 12h18',
  'M12 3c3 3 3 15 0 18',
  'M12 3c-3 3-3 15 0 18',
])
export const ChevronDownIcon = createIcon(['M6 9l6 6 6-6'])
export const ArrowLeftIcon = createIcon(['M19 12H5', 'M12 19l-7-7 7-7'])
export const InfoIcon = createIcon([
  'M12 16v-4',
  'M12 8h.01',
  'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
])

export const PencilIcon = createIcon([
  'M12 20h9',
  'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z',
])

export const CalendarIcon = createIcon([
  'M8 2v4',
  'M16 2v4',
  'M3 10h18',
  'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
])

export const ExternalLinkIcon = createIcon([
  'M15 3h6v6',
  'M10 14 21 3',
  'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
])

export const EyeIcon = createIcon([
  'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z',
  'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
])

export const StarIcon = createIcon([
  'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z',
])
export const SpamIcon = createIcon([
  'M7.9 2h8.2L22 7.9v8.2L16.1 22H7.9L2 16.1V7.9z',
  'M12 8v4',
  'M12 16h.01',
])
export const ChartIcon = createIcon(['M3 20h18', 'M6 16v-5', 'M11 16V6', 'M16 16v-8'])
export const CloseIcon = createIcon(['M18 6 6 18', 'M6 6l12 12'])

export const SendIcon = createIcon(['M22 2 11 13', 'M22 2 15 22l-4-9-9-4 20-7z'])

export const PlusIcon = createIcon(['M12 5v14', 'M5 12h14'])
export const SearchIcon = createIcon(['M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z', 'M21 21l-4.3-4.3'])
export const UndoIcon = createIcon(['M3 7v6h6', 'M3 13a9 9 0 1 0 3-7.7L3 8'])
export const TagIcon = createIcon([
  'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z',
  'M7.5 7.5h.01',
])
export const EyeOffIcon = createIcon([
  'M17.9 17.9A10.1 10.1 0 0 1 12 19c-6.4 0-10-7-10-7a18.5 18.5 0 0 1 5.1-5.9',
  'M9.9 5.2A9.7 9.7 0 0 1 12 5c6.4 0 10 7 10 7a18.5 18.5 0 0 1-2.2 3.2',
  'M1 1l22 22',
])
export const SlidersIcon = createIcon([
  'M4 21v-7',
  'M4 10V3',
  'M12 21v-9',
  'M12 8V3',
  'M20 21v-5',
  'M20 12V3',
  'M1 14h6',
  'M9 8h6',
  'M17 16h6',
])
export const CommentIcon = createIcon([
  'M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z',
])
export const LanguagesIcon = createIcon([
  'M5 8l6 6',
  'M4 14l6-6 2-3',
  'M2 5h12',
  'M7 2h1',
  'M22 22l-5-10-5 10',
  'M14 18h6',
])
export const PaperclipIcon = createIcon([
  'M21 11l-8.5 8.5a5 5 0 0 1-7-7L14 4a3.5 3.5 0 0 1 5 5l-8.5 8.5a2 2 0 0 1-3-3L15 7',
])

export const InboxIcon = createIcon([
  'M22 12h-6l-2 3h-4l-2-3H2',
  'M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.7 4H7.3a2 2 0 0 0-1.8 1.1z',
])
export const MailsIcon = createIcon([
  'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  'M22 7l-10 6L2 7',
])
export const ClockIcon = createIcon(['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z', 'M12 6v6l4 2'])
export const CheckCircleIcon = createIcon([
  'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
  'M8 12l3 3 5-6',
])
export const XCircleIcon = createIcon([
  'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
  'M15 9l-6 6',
  'M9 9l6 6',
])
export const AlertTriangleIcon = createIcon([
  'M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  'M12 9v4',
  'M12 17h.01',
])
export const LoaderIcon = createIcon([
  'M12 2v4',
  'M12 18v4',
  'M4.9 4.9l2.8 2.8',
  'M16.3 16.3l2.8 2.8',
  'M2 12h4',
  'M18 12h4',
  'M4.9 19.1l2.8-2.8',
  'M16.3 7.7l2.8-2.8',
])
export const AlertCircleIcon = createIcon([
  'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
  'M12 8v4',
  'M12 16h.01',
])

export const ReplyIcon = createIcon(['M9 14 4 9l5-5', 'M20 20v-7a4 4 0 0 0-4-4H4'])
export const ForwardIcon = createIcon(['M15 14l5-5-5-5', 'M4 20v-7a4 4 0 0 1 4-4h12'])
export const ShareIcon = createIcon([
  'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  'M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  'M18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  'M8.6 13.5l6.8 4',
  'M15.4 6.5l-6.8 4',
])
export const CheckIcon = createIcon(['M20 6 9 17l-5-5'])
export const BotIcon = createIcon([
  'M12 8V4H8',
  'M5 8h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z',
  'M2 14h2',
  'M20 14h2',
  'M15 13v2',
  'M9 13v2',
])
export const UserIcon = createIcon(['M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z', 'M4 21a8 8 0 0 1 16 0'])
export const DatabaseIcon = createIcon([
  'M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3z',
  'M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6',
  'M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6',
])
export const RefreshIcon = createIcon(['M21 12a9 9 0 1 1-3-6.7L21 8', 'M21 3v5h-5'])
