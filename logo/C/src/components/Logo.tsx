import React from 'react';

export interface LogoProps {
  size?: number;
  variant?: 'color' | 'mono-dark' | 'mono-light';
  showWordmark?: boolean;
  className?: string;
}

const VARIANT_STYLES = {
  color: {
    left: { fill: '#0b57d0', opacity: 1 },
    topRight: { fill: '#4285f4', opacity: 1 },
    bottomRight: { fill: '#a8c7fa', opacity: 1 },
  },
  'mono-dark': {
    left: { fill: '#1f1f1f', opacity: 1 },
    topRight: { fill: '#1f1f1f', opacity: 0.75 },
    bottomRight: { fill: '#1f1f1f', opacity: 0.45 },
  },
  'mono-light': {
    left: { fill: '#ffffff', opacity: 1 },
    topRight: { fill: '#ffffff', opacity: 0.75 },
    bottomRight: { fill: '#ffffff', opacity: 0.45 },
  },
} as const;

export const Logo: React.FC<LogoProps> = ({
  size = 32,
  variant = 'color',
  showWordmark = false,
  className = '',
}) => {
  const palette = VARIANT_STYLES[variant];

  const icon = (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role={showWordmark ? undefined : 'img'}
      aria-label={showWordmark ? undefined : 'Folio'}
      aria-hidden={showWordmark ? true : undefined}
      className={showWordmark ? 'shrink-0' : className || undefined}
    >
      <rect
        x="36"
        y="36"
        width="84"
        height="184"
        rx="24"
        fill={palette.left.fill}
        fillOpacity={palette.left.opacity}
      />
      <rect
        x="136"
        y="36"
        width="84"
        height="84"
        rx="24"
        fill={palette.topRight.fill}
        fillOpacity={palette.topRight.opacity}
      />
      <circle
        cx="178"
        cy="178"
        r="42"
        fill={palette.bottomRight.fill}
        fillOpacity={palette.bottomRight.opacity}
      />
    </svg>
  );

  if (!showWordmark) {
    return icon;
  }

  return (
    <span
      className={`inline-flex items-center gap-2${className ? ` ${className}` : ''}`}
    >
      {icon}
      <span
        className="font-semibold tracking-tight text-[#1f1f1f]"
        style={{ fontSize: Math.round(size * 0.625) }}
      >
        Folio
      </span>
    </span>
  );
};

export default Logo;
