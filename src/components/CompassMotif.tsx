interface CompassMotifProps {
  size?: number;
  bearingDeg?: number;
  searching?: boolean;
  honestTone?: boolean;
  className?: string;
}

export function CompassMotif({
  size = 40,
  bearingDeg = 32,
  searching = false,
  honestTone = false,
  className = '',
}: CompassMotifProps) {
  const accent = honestTone ? '#B45309' : '#0F766E';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Outer calibrated ring */}
      <circle
        cx="32"
        cy="32"
        r="28"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeOpacity="0.22"
      />
      <circle
        cx="32"
        cy="32"
        r="23"
        stroke="currentColor"
        strokeWidth="0.75"
        strokeDasharray="2 3"
        strokeOpacity="0.28"
      />

      {/* Cardinal ticks */}
      <line
        x1="32"
        y1="4"
        x2="32"
        y2="9"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeOpacity="0.45"
      />
      <line
        x1="32"
        y1="55"
        x2="32"
        y2="60"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeOpacity="0.45"
      />
      <line
        x1="4"
        y1="32"
        x2="9"
        y2="32"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeOpacity="0.45"
      />
      <line
        x1="55"
        y1="32"
        x2="60"
        y2="32"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeOpacity="0.45"
      />

      {/* Subtle diagonal secondary star */}
      <path
        d="M20 20L29 29M44 44L35 35M44 20L35 29M20 44L29 35"
        stroke="currentColor"
        strokeWidth="0.9"
        strokeOpacity="0.22"
        strokeLinecap="round"
      />

      {/* Rotating compass needle */}
      <g
        className={
          searching
            ? 'animate-compass-search origin-[32px_32px]'
            : 'transition-transform duration-500 ease-out origin-[32px_32px]'
        }
        style={
          searching ? undefined : { transform: `rotate(${bearingDeg}deg)` }
        }
      >
        {/* North pointer */}
        <polygon points="32,12 36.5,32 32,30 27.5,32" fill={accent} />
        {/* South pointer */}
        <polygon
          points="32,52 36.5,32 32,34 27.5,32"
          fill="currentColor"
          fillOpacity="0.2"
        />
        {/* Pivot */}
        <circle
          cx="32"
          cy="32"
          r="2.8"
          fill="#FFFFFF"
          stroke={accent}
          strokeWidth="1.5"
        />
      </g>
    </svg>
  );
}
