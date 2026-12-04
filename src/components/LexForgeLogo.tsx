interface LexForgeLogoProps {
  compact?: boolean;
  className?: string;
}

/**
 * Distinctive LexForge emblem combining legal scales, interconnected compliance nodes,
 * and engineering hexagonal geometry.
 */
export function LexForgeLogo({ compact = false, className = "" }: LexForgeLogoProps) {
  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width="36"
        height="36"
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="lexforgeHexGrad" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3867E8" />
            <stop offset="100%" stopColor="#22D3EE" />
          </linearGradient>
          <linearGradient id="lexforgeFill" x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1B2E59" />
            <stop offset="100%" stopColor="#101B33" />
          </linearGradient>
        </defs>
        {/* Engineering hexagonal outer frame */}
        <path
          d="M20 2.5L35 11.2V28.8L20 37.5L5 28.8V11.2L20 2.5Z"
          fill="url(#lexforgeFill)"
          stroke="url(#lexforgeHexGrad)"
          strokeWidth="1.75"
        />
        {/* Central legal pillar & scale beam */}
        <path d="M20 9.5V29.5" stroke="#93C5FD" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M11 15.5H29" stroke="url(#lexforgeHexGrad)" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M15.5 29.5H24.5" stroke="#3867E8" strokeWidth="1.8" strokeLinecap="round" />
        {/* Left & right legal scale suspension triangles */}
        <path d="M11 15.5L8.2 22.5H13.8L11 15.5Z" stroke="#22D3EE" strokeWidth="1.35" strokeLinejoin="round" />
        <path d="M29 15.5L26.2 22.5H31.8L29 15.5Z" stroke="#8B5CF6" strokeWidth="1.35" strokeLinejoin="round" />
        {/* Interconnected compliance nodes */}
        <circle cx="20" cy="9.5" r="2.2" fill="#22D3EE" />
        <circle cx="20" cy="15.5" r="2.1" fill="#3867E8" stroke="#E2E8F0" strokeWidth="0.9" />
        <circle cx="11" cy="15.5" r="1.7" fill="#22D3EE" />
        <circle cx="29" cy="15.5" r="1.7" fill="#A78BFA" />
      </svg>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-base font-bold tracking-tight text-foreground">
            LEX<span className="text-cyan">FORGE</span>
          </span>
          <span className="mt-0.5 text-[10px] font-medium tracking-wider text-muted-foreground uppercase">
            Compliance Engineering
          </span>
        </div>
      )}
    </div>
  );
}