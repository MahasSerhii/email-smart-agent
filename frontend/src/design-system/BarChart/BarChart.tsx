import { cn } from '../utils/cn'

export enum BarTone {
  Primary = 'primary',
  Accent = 'accent',
}

export enum BarDirection {
  Columns = 'columns',
  Rows = 'rows',
}

export interface BarSegment {
  value: number
  tone: BarTone
  title?: string
}

export interface BarItem {
  label: string
  caption?: string
  segments: BarSegment[]
}

export type BarChartProps = {
  items: BarItem[]
  ariaLabel: string
  direction?: BarDirection
  className?: string
}

const FULL = 100
const MIN_VISIBLE = 2

const TONE_FILL: Record<BarTone, string> = {
  [BarTone.Primary]: 'fill-primary/70',
  [BarTone.Accent]: 'fill-ring',
}

const COLUMNS_WRAPPER = 'flex h-36 items-end gap-1'
const COLUMN = 'flex h-full min-w-0 flex-1 flex-col justify-end gap-1'
const COLUMN_LABEL = 'truncate text-center text-[10px] text-muted-foreground'
const ROWS_WRAPPER = 'flex flex-col gap-3'
const ROW_HEAD = 'flex items-baseline justify-between gap-3 text-sm'
const ROW_LABEL = 'min-w-0 truncate font-medium'
const ROW_CAPTION = 'shrink-0 text-xs text-muted-foreground'
const COLUMN_SVG = 'h-full w-full min-h-0 flex-1'
const ROW_SVG = 'h-2.5 w-full rounded-full'
const TRACK_FILL = 'fill-secondary'

interface Slice {
  key: string
  tone: BarTone
  title?: string
  start: number
  size: number
}

const totalOf = (item: BarItem): number =>
  item.segments.reduce((sum, segment) => sum + segment.value, 0)

const barSize = (total: number, max: number): number =>
  total <= 0 ? 0 : Math.max((total / max) * FULL, MIN_VISIBLE)

const slicesOf = (item: BarItem, max: number): Slice[] => {
  const total = totalOf(item)
  const length = barSize(total, max)
  let start = 0
  return item.segments.map((segment) => {
    const size = total > 0 ? (segment.value / total) * length : 0
    const slice = { key: segment.tone, tone: segment.tone, title: segment.title, start, size }
    start += size
    return slice
  })
}

const ColumnBar = ({ item, max }: { item: BarItem; max: number }) => (
  <svg
    className={COLUMN_SVG}
    viewBox={`0 0 ${FULL} ${FULL}`}
    preserveAspectRatio="none"
    role="presentation"
  >
    <title>{item.caption}</title>
    {slicesOf(item, max).map((slice) => (
      <rect
        key={slice.key}
        className={TONE_FILL[slice.tone]}
        x={0}
        width={FULL}
        y={FULL - slice.start - slice.size}
        height={slice.size}
      >
        <title>{slice.title}</title>
      </rect>
    ))}
  </svg>
)

const RowBar = ({ item, max }: { item: BarItem; max: number }) => (
  <svg
    className={ROW_SVG}
    viewBox={`0 0 ${FULL} 10`}
    preserveAspectRatio="none"
    role="presentation"
  >
    <rect className={TRACK_FILL} x={0} y={0} width={FULL} height={10} />
    {slicesOf(item, max).map((slice) => (
      <rect
        key={slice.key}
        className={TONE_FILL[slice.tone]}
        x={slice.start}
        y={0}
        width={slice.size}
        height={10}
      >
        <title>{slice.title}</title>
      </rect>
    ))}
  </svg>
)

export const BarChart = ({
  items,
  ariaLabel,
  direction = BarDirection.Columns,
  className,
}: BarChartProps) => {
  const max = Math.max(1, ...items.map(totalOf))

  if (direction === BarDirection.Rows)
    return (
      <ul role="img" aria-label={ariaLabel} className={cn(ROWS_WRAPPER, className)}>
        {items.map((item) => (
          <li key={item.label} className="flex flex-col gap-1">
            <div className={ROW_HEAD}>
              <span className={ROW_LABEL}>{item.label}</span>
              <span className={ROW_CAPTION}>{item.caption}</span>
            </div>
            <RowBar item={item} max={max} />
          </li>
        ))}
      </ul>
    )

  return (
    <div role="img" aria-label={ariaLabel} className={cn(COLUMNS_WRAPPER, className)}>
      {items.map((item) => (
        <div key={item.label} className={COLUMN}>
          <ColumnBar item={item} max={max} />
          <span className={COLUMN_LABEL}>{item.label}</span>
        </div>
      ))}
    </div>
  )
}
