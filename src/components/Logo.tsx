/** The Garis mark: a rounded tile cut by three diagonal lines, like a fresh fade line. */
export function Mark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" className="mark">
      <rect width="40" height="40" rx="10" fill="var(--ink)" />
      <g clipPath="url(#garis-clip)">
        <path d="M-4 30 L30 -4" stroke="var(--red)" strokeWidth="6" />
        <path d="M6 40 L40 6" stroke="var(--paper)" strokeWidth="3.2" />
        <path d="M15 47 L47 15" stroke="var(--navy-bright)" strokeWidth="6" />
      </g>
      <defs>
        <clipPath id="garis-clip">
          <rect width="40" height="40" rx="10" />
        </clipPath>
      </defs>
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="wordmark">
      <Mark />
      <span className="wordmark-text">
        GARIS<small>Barber Co.</small>
      </span>
    </span>
  );
}
