interface IslamicEmblemProps {
  className?: string;
}

export function IslamicEmblem({ className = 'w-8 h-8' }: IslamicEmblemProps) {
  return (
    <svg
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="10"
        y="10"
        width="28"
        height="28"
        rx="2"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <rect
        x="10"
        y="10"
        width="28"
        height="28"
        rx="2"
        transform="rotate(45 24 24)"
        stroke="currentColor"
        strokeWidth="2.2"
      />
      <circle cx="24" cy="24" r="6.5" stroke="#D97706" strokeWidth="2.2" />
      <circle cx="24" cy="24" r="2.2" fill="#D97706" />
    </svg>
  );
}
