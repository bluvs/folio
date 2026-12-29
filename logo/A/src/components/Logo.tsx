import React from 'react';

export interface LogoProps {
  size?: number;
  variant?: 'color' | 'mono-dark' | 'mono-light';
  showWordmark?: boolean;
  className?: string;
}

const PALETTE: Record<
  NonNullable<LogoProps['variant']>,
  [
    { fill: string; fillOpacity?: number },
    { fill: string; fillOpacity?: number },
    { fill: string; fillOpacity?: number },
  ]
> = {
  color: [
    { fill: '#0b57d0' },
    { fill: '#4285f4' },
    { fill: '#a8c7fa' },
  ],
  'mono-dark': [
    { fill: '#1f1f1f', fillOpacity: 1 },
    { fill: '#1f1f1f', fillOpacity: 0.75 },
    { fill: '#1f1f1f', fillOpacity: 0.45 },
  ],
  'mono-light': [
    { fill: '#ffffff', fillOpacity: 1 },
    { fill: '#ffffff', fillOpacity: 0.75 },
    { fill: '#ffffff', fillOpacity: 0.45 },
  ],
};

export const Logo: React.FC<LogoProps> = ({
  size = 32,
  variant = 'color',
  showWordmark = false,
  className = '',
}) => {
  const [stem, topBar, midBar] = PALETTE[variant];

  const icon = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Folio"
      className={showWordmark ? 'shrink-0' : className || undefined}
    >
      <rect
        x="48"
        y="36"
        width="52"
        height="184"
        rx="20"
        fill={stem.fill}
        fillOpacity={stem.fillOpacity}
      />
      <rect
        x="116"
        y="36"
        width="96"
        height="52"
        rx="20"
        fill={topBar.fill}
        fillOpacity={topBar.fillOpacity}
      />
      <rect
        x="116"
        y="104"
        width="68"
        height="52"
        rx="20"
        fill={midBar.fill}
        fillOpacity={midBar.fillOpacity}
      />
    </svg>
  );

  if (!showWordmark) {
    return icon;
  }

  const wordmarkColor =
    variant === 'mono-light' ? 'text-[#ffffff]' : 'text-[#1f1f1f]';

  return (
    <span
      className={`inline-flex items-center select-none ${className}`.trim()}
      style={{ gap: Math.round(size * 0.25) }}
    >
      {icon}
      <span
        className={`font-semibold tracking-tight ${wordmarkColor}`}
        style={{ fontSize: Math.round(size * 0.625), lineHeight: 1 }}
      >
        Folio
      </span>
    </span>
  );
};

export default Logo;
