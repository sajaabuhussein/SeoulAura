import type { CSSProperties } from 'react';

import { wavePath } from './wave.ts';

interface WaveEdgeProps {
  readonly n: number;
  readonly h: number;
  readonly base: number;
  readonly amp: number;
  readonly fill: string;
  readonly className?: string;
  readonly style?: CSSProperties;
}

/** Full-width scalloped edge; stretches horizontally with the page (`preserveAspectRatio="none"`). */
export function WaveEdge({ n, h, base, amp, fill, className, style }: WaveEdgeProps) {
  return (
    <svg aria-hidden="true" width="100%" height={h} viewBox={`0 0 1440 ${String(h)}`} preserveAspectRatio="none" className={className} style={style}>
      <path d={wavePath(n, h, base, amp)} fill={fill} />
    </svg>
  );
}
