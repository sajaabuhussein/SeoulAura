import { BowPaths } from './Bow.tsx';

/** Round "something pretty is inside" sticker overlapping the hero photo. */
export function HeroSticker() {
  return (
    <svg
      role="img"
      aria-label="Sticker: something pretty is inside"
      width="150"
      height="150"
      viewBox="0 0 150 150"
      className="absolute left-[-44px] bottom-[36px]"
      style={{ transform: 'rotate(-10deg)' }}
    >
      <defs>
        <path id="heroarcT" d="M23,75 A52,52 0 0,1 127,75" />
        <path id="heroarcB" d="M25,75 A50,50 0 0,0 125,75" />
      </defs>
      <circle cx="75" cy="75" r="68" fill="#FBF5F0" stroke="#6E0F1C" strokeWidth="2" />
      <circle cx="75" cy="75" r="61" fill="none" stroke="#6E0F1C" strokeWidth="0.7" />
      <text fontFamily="Montserrat, sans-serif" fontSize="8" fontWeight="700" letterSpacing="2.6" fill="#6E0F1C" textAnchor="middle">
        <textPath href="#heroarcT" startOffset="50%">SOMETHING PRETTY</textPath>
      </text>
      <text fontFamily="Montserrat, sans-serif" fontSize="8" fontWeight="700" letterSpacing="2.6" fill="#6E0F1C" textAnchor="middle">
        <textPath href="#heroarcB" startOffset="50%">IS INSIDE</textPath>
      </text>
      <g transform="translate(45 53) scale(0.5)" fill="none" stroke="#6E0F1C" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
        <BowPaths />
      </g>
    </svg>
  );
}
