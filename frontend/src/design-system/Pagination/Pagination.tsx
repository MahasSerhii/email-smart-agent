import { Button } from '../Button/Button'
import { ButtonSize, ButtonVariant } from '../Button/Button.types'
import { ChevronDownIcon } from '../Icons/Icons'
import { PAGINATION, PAGINATION_RANGE } from '../styles'

export type PaginationProps = {
  rangeLabel: string
  previousLabel: string
  nextLabel: string
  hasPrevious: boolean
  hasNext: boolean
  onPrevious: () => void
  onNext: () => void
}

export const Pagination = ({
  rangeLabel,
  previousLabel,
  nextLabel,
  hasPrevious,
  hasNext,
  onPrevious,
  onNext,
}: PaginationProps) => (
  <nav className={PAGINATION} aria-label={rangeLabel}>
    <span className={PAGINATION_RANGE}>{rangeLabel}</span>
    <Button
      variant={ButtonVariant.Ghost}
      size={ButtonSize.IconRound}
      disabled={!hasPrevious}
      aria-label={previousLabel}
      title={previousLabel}
      onClick={onPrevious}
    >
      <ChevronDownIcon className="size-4 rotate-90" />
    </Button>
    <Button
      variant={ButtonVariant.Ghost}
      size={ButtonSize.IconRound}
      disabled={!hasNext}
      aria-label={nextLabel}
      title={nextLabel}
      onClick={onNext}
    >
      <ChevronDownIcon className="size-4 -rotate-90" />
    </Button>
  </nav>
)
