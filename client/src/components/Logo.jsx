// Receipt glyph (zigzag tear-off edge, two ink lines, one red line) + wordmark, with the company name under it.
// tone="ink" for cream backgrounds, tone="light" for the navy panel. Pass sub={null} for the wordmark alone.
export const BRAND_SUB = 'Zaki and Sons';

export default function Logo({ size = 30, tone = 'ink', word = true, sub = BRAND_SUB }) {
  return (
    <span className={`logo logo-${tone}`}>
      <svg width={size * 0.8} height={size} viewBox="0 0 24 30" aria-hidden="true" focusable="false">
        <path d="M2 1H22V27L18.67 24.5L15.33 27L12 24.5L8.67 27L5.33 24.5L2 27Z" fill="currentColor" />
        <path d="M6 8H18M6 13H18" stroke="var(--logo-line)" strokeWidth="2" strokeLinecap="round" />
        <path d="M6 18H12" stroke="#f03a2a" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
      {word && (
        <span className="logo-text">
          <span className="logo-word">ReceipTap</span>
          {sub && <span className="logo-sub">{sub}</span>}
        </span>
      )}
    </span>
  );
}
