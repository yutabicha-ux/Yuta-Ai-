export function BrandMark({ size = 28 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="8" fill="#5865F2" />
      <path
        d="M9 11.5C9 10.6716 9.67157 10 10.5 10H14.5C15.3284 10 16 10.6716 16 11.5V20.5C16 21.3284 15.3284 22 14.5 22H10.5C9.67157 22 9 21.3284 9 20.5V11.5Z"
        fill="white"
        fillOpacity="0.95"
      />
      <rect x="18" y="10" width="5" height="5" rx="1.5" fill="white" fillOpacity="0.85" />
      <rect x="18" y="17" width="5" height="5" rx="1.5" fill="white" fillOpacity="0.6" />
    </svg>
  );
}
