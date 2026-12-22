'use client'

import { cn } from '../utils/cn'
import { StarIcon } from '../Icons/Icons'
import {
  RATING_GROUP,
  RATING_STAR,
  RATING_STAR_FILL,
  RATING_STAR_OFF,
  RATING_STAR_ON,
} from '../styles'

export type StarRatingProps = {
  value: number
  onChange: (value: number) => void
  label: string
  starLabel: (stars: number) => string
  max?: number
  disabled?: boolean
}

const DEFAULT_MAX = 5

export const StarRating = ({
  value,
  onChange,
  label,
  starLabel,
  max = DEFAULT_MAX,
  disabled,
}: StarRatingProps) => (
  <div role="radiogroup" aria-label={label} className={RATING_GROUP}>
    {Array.from({ length: max }, (_, index) => index + 1).map((stars) => {
      const isOn = stars <= value
      return (
        <button
          key={stars}
          type="button"
          role="radio"
          aria-checked={stars === value}
          aria-label={starLabel(stars)}
          title={starLabel(stars)}
          disabled={disabled}
          className={cn(RATING_STAR, isOn ? RATING_STAR_ON : RATING_STAR_OFF)}
          onClick={() => onChange(stars === value ? 0 : stars)}
        >
          <StarIcon width={26} height={26} className={isOn ? RATING_STAR_FILL : undefined} />
        </button>
      )
    })}
  </div>
)
