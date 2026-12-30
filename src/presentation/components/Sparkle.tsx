import type { CSSProperties } from 'react';

const SPARKLE_PATH =
  'M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0Z';

interface SparkleProps {
  readonly size: number;
  readonly fill: string;
  readonly style?: CSSProperties;
}

/** The 4-point sparkle used as decoration and as the review star glyph. */
export function Sparkle({ size, fill, style }: SparkleProps) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" style={style}>
      <path d={SPARKLE_PATH} fill={fill} />
    </svg>
  );
}
