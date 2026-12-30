/** Stroke paths of the brand bow, shared by the hero bow and the hero sticker. */
export function BowPaths() {
  return (
    <>
      <path d="M57,29 C40,8 14,10 16,24 C18,36 42,36 57,31" />
      <path d="M57,30 C44,17 25,17 25,24 C25,31 44,32 57,31" />
      <path d="M63,29 C80,8 106,10 104,24 C102,36 78,36 63,31" />
      <path d="M63,30 C76,17 95,17 95,24 C95,31 76,32 63,31" />
      <ellipse cx="60" cy="30" rx="5" ry="4.5" />
      <path d="M57,34 C50,50 42,62 32,84" />
      <path d="M61,35 C56,52 49,66 41,86" />
      <path d="M32,84 L41,86" />
      <path d="M63,34 C70,50 78,62 88,84" />
      <path d="M60,35 C66,52 72,66 79,87" />
      <path d="M88,84 L79,87" />
    </>
  );
}

/** The petal-coloured bow above the hero heading. */
export function Bow() {
  return (
    <svg aria-hidden="true" width="96" height="72" viewBox="0 0 120 90" style={{ transform: 'rotate(-6deg)' }}>
      <g fill="none" stroke="#F4C9CF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
        <BowPaths />
      </g>
    </svg>
  );
}
