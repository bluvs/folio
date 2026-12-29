export interface LogoProps {
  size?: number;
  variant?: 'color' | 'mono-dark' | 'mono-light';
  showWordmark?: boolean;
  className?: string;
}

const SHEET_PATH =
  'M 68 28 H 152 L 212 88 V 204 A 24 24 0 0 1 188 228 H 68 A 24 24 0 0 1 44 204 V 52 A 24 24 0 0 1 68 28 Z';

const FLAP_PATH =
  'M 152 28 V 72 A 16 16 0 0 0 168 88 H 212 Z';

const PALETTE = {
  color: {
    base: '#0b57d0',
    flap: '#a8c7fa',
    flapOpacity: 1,
  },
  'mono-dark': {
    base: '#1f1f1f',
    flap: '#1f1f1f',
    flapOpacity: 0.45,
  },
  'mono-light': {
    base: '#ffffff',
    flap: '#ffffff',
    flapOpacity: 0.45,
  },
} as const;

export function Logo({
  size = 32,
  variant = 'color',
  showWordmark = false,
  className = '',
}: LogoProps) {
  const { base, flap, flapOpacity } = PALETTE[variant];

  const icon = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={showWordmark ? 'shrink-0' : className}
      role={showWordmark ? undefined : 'img'}
      aria-label={showWordmark ? undefined : 'Folio'}
      aria-hidden={showWordmark ? true : undefined}
    >
      <path d={SHEET_PATH} fill={base} />
      <path
        d={FLAP_PATH}
        fill={flap}
        fillOpacity={flapOpacity < 1 ? flapOpacity : undefined}
      />
    </svg>
  );

  if (!showWordmark) {
    return icon;
  }

  return (
    <span className={`inline-flex items-center gap-2 ${className}`.trim()}>
      {icon}
      <span
        className="font-semibold tracking-tight text-[#1f1f1f] leading-none"
        style={{ fontSize: Math.round(size * 0.62) }}
      >
        Folio
      </span>
    </span>
  );
}
