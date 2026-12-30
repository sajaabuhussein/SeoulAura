/** "Admit one to your glow era" ticket on the quiz promo card. */
export function Ticket() {
  return (
    <svg
      role="img"
      aria-label="Ticket: admit one to your glow era"
      width="340"
      height="150"
      viewBox="0 0 340 150"
      className="max-w-full"
      style={{ transform: 'rotate(-5deg)' }}
    >
      <path d="M4,4 H336 V58 A17,17 0 0,0 336,92 V146 H4 V92 A17,17 0 0,0 4,58 Z" fill="#FBF5F0" stroke="#6E0F1C" strokeWidth="2.5" />
      <line x1="78" y1="16" x2="78" y2="134" stroke="#6E0F1C" strokeWidth="1.2" strokeDasharray="5 5" />
      <text x="41" y="92" textAnchor="middle" fontFamily="'Rozha One', serif" fontSize="46" fill="#6E0F1C">S</text>
      <text x="207" y="52" textAnchor="middle" fontFamily="Montserrat, sans-serif" fontSize="11" fontWeight="700" letterSpacing="4" fill="#6E0F1C">ADMIT ONE</text>
      <text x="207" y="94" textAnchor="middle" fontFamily="'Rozha One', serif" fontSize="27" fill="#6E0F1C">to your glow era</text>
      <text x="207" y="122" textAnchor="middle" fontFamily="Montserrat, sans-serif" fontSize="9" fontWeight="600" letterSpacing="3" fill="#6E0F1C">VALID FOREVER</text>
    </svg>
  );
}
