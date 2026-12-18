interface RobotMascotProps {
  className?: string;
  label?: string;
}

export function RobotMascot({ className = 'w-8 h-8', label }: RobotMascotProps) {
  return (
    <svg
      className={className}
      viewBox="8 4 48 58"
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    >
      <ellipse cx="32" cy="59.5" rx="11" ry="2.2" fill="currentColor" opacity="0.22" />
      <path
        d="M21.5 41.5C21.5 38.2 26.2 36.2 32 36.2C37.8 36.2 42.5 38.2 42.5 41.5V48.5C42.5 53.2 37.8 56.2 32 56.2C26.2 56.2 21.5 53.2 21.5 48.5V41.5Z"
        fill="#f8f9fa"
        stroke="#111111"
        strokeWidth="1.6"
      />
      <path
        d="M25.5 39.8C25.5 39.8 24.5 44.5 25.2 49.5"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.85"
      />
      <path
        d="M22.2 47.4L28.5 49.2L30.2 48.2H33.8L35.5 49.2L41.8 47.4"
        fill="none"
        stroke="#4b5563"
        strokeWidth="1.25"
        strokeLinejoin="round"
      />
      <path
        d="M20.8 38.2C17.2 39.6 15.2 44.2 15.8 48.6C16.1 50.4 18.2 50.8 19.3 49.2C20.5 47.3 21.2 43.2 21.4 39.6"
        fill="#e9ecef"
        stroke="#111111"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M43.2 38.2C46.8 39.6 48.8 44.2 48.2 48.6C47.9 50.4 45.8 50.8 44.7 49.2C43.5 47.3 42.8 43.2 42.6 39.6"
        fill="#e9ecef"
        stroke="#111111"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <rect
        x="28.2"
        y="33.5"
        width="7.6"
        height="4.2"
        rx="1.6"
        fill="#d1d5db"
        stroke="#111111"
        strokeWidth="1.4"
      />
      <path
        d="M27.5 8.5C27.5 6.8 29.4 6 32 6C34.6 6 36.5 6.8 36.5 8.5H27.5Z"
        fill="#e5e7eb"
        stroke="#111111"
        strokeWidth="1.4"
      />
      <rect
        x="13.5"
        y="17.5"
        width="3.6"
        height="9.5"
        rx="1.8"
        fill="#d1d5db"
        stroke="#111111"
        strokeWidth="1.4"
      />
      <rect
        x="46.9"
        y="17.5"
        width="3.6"
        height="9.5"
        rx="1.8"
        fill="#d1d5db"
        stroke="#111111"
        strokeWidth="1.4"
      />
      <rect
        x="16.5"
        y="8.2"
        width="31"
        height="26.2"
        rx="11.5"
        fill="#ffffff"
        stroke="#111111"
        strokeWidth="1.6"
      />
      <path
        d="M21.5 12.2C23.5 10.6 26.2 10 29 10"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect
        x="19.6"
        y="12.2"
        width="24.8"
        height="18.2"
        rx="8.2"
        fill="#0b0d12"
        stroke="#1f2937"
        strokeWidth="1.1"
      />
      <path
        d="M22.8 14.8C25.2 13.7 28.5 13.5 31.2 13.8"
        fill="none"
        stroke="#9ca3af"
        strokeWidth="1.2"
        strokeLinecap="round"
        opacity="0.45"
      />
      <path
        d="M24.2 20.6C24.2 19.2 25.3 18.4 26.6 18.4C27.9 18.4 29 19.2 29 20.6C29 21.3 28.2 21.6 26.6 21.6C25 21.6 24.2 21.3 24.2 20.6Z"
        fill="#ffffff"
      />
      <path
        d="M35 20.6C35 19.2 36.1 18.4 37.4 18.4C38.7 18.4 39.8 19.2 39.8 20.6C39.8 21.3 39 21.6 37.4 21.6C35.8 21.6 35 21.3 35 20.6Z"
        fill="#ffffff"
      />
      <path
        d="M29.8 24.8C29.8 26.4 30.8 27.4 32 27.4C33.2 27.4 34.2 26.4 34.2 24.8C32.8 25.1 31.2 25.1 29.8 24.8Z"
        fill="#e5e7eb"
      />
    </svg>
  );
}
