interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export function Logo({ size = 28, showWordmark = false, className = '' }: LogoProps) {
  const icon = (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 256 256"
      fill="none"
      width={size}
      height={size}
      className={showWordmark ? 'shrink-0' : className}
      aria-hidden={showWordmark ? true : undefined}
      role={showWordmark ? undefined : 'img'}
      aria-label={showWordmark ? undefined : 'Folio'}
    >
      <rect x="36" y="36" width="84" height="184" rx="24" fill="#0b57d0" />
      <rect x="136" y="36" width="84" height="84" rx="24" fill="#4285f4" />
      <circle cx="178" cy="178" r="42" fill="#a8c7fa" />
    </svg>
  );

  if (!showWordmark) {
    return icon;
  }

  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      {icon}
      <span className="text-[17px] font-semibold leading-none tracking-tight text-[var(--app-ink,#1f1f1f)]">
        Folio
      </span>
    </span>
  );
}
