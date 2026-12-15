import type { GarmentCategory } from '../../types';

interface GarmentIconProps {
  category: GarmentCategory;
  className?: string;
}

export function GarmentIcon({ category, className = 'w-10 h-10' }: GarmentIconProps) {
  if (category === 'top') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M22 10L10 18L15 30L21 26V54H43V26L49 30L54 18L42 10C40 15 36.5 17 32 17C27.5 17 24 15 22 10Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="miter"
        />
        <line
          x1="21"
          y1="30"
          x2="43"
          y2="30"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
      </svg>
    );
  }

  if (category === 'trousers') {
    return (
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className={className}
        aria-hidden="true"
      >
        <path
          d="M19 10H45L47 54H36L32 29L28 54H17L19 10Z"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="miter"
        />
        <line
          x1="19"
          y1="16"
          x2="45"
          y2="16"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M21 12H43L50 52H14L21 12Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="miter"
      />
      <line
        x1="19"
        y1="26"
        x2="45"
        y2="26"
        stroke="currentColor"
        strokeWidth="1"
        strokeDasharray="3 3"
      />
    </svg>
  );
}
