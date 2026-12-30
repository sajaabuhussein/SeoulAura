import { Sparkle } from './Sparkle.tsx';

interface SparkleRatingProps {
  /** Whole stars filled, 0..5. */
  readonly rating: number;
  /** `dark` is for wine cards: petal stars on wine. */
  readonly tone?: 'light' | 'dark';
}

/** Five sparkles with `rating` filled; announced once as "N out of 5 stars". */
export function SparkleRating({ rating, tone = 'light' }: SparkleRatingProps) {
  const filled = tone === 'dark' ? '#F4C9CF' : '#6E0F1C';
  const empty = tone === 'dark' ? '#7A2A36' : '#F4C9CF';
  const whole = Math.min(5, Math.max(0, Math.round(rating)));
  return (
    <div role="img" aria-label={`${String(whole)} out of 5 stars`} className="flex gap-[4px]">
      {[0, 1, 2, 3, 4].map((index) => (
        <Sparkle key={index} size={16} fill={index < whole ? filled : empty} />
      ))}
    </div>
  );
}
