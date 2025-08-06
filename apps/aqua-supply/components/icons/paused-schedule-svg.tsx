interface PausedScheduleSvgProps {
  width?: number;
  height?: number;
  className?: string;
}

export default function PausedScheduleSvg({
  width = 14,
  height = 14,
  className,
}: PausedScheduleSvgProps) {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 14 14"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        d="M12.25 7.5835V3.50016C12.25 3.19074 12.1271 2.894 11.9083 2.6752C11.6895 2.45641 11.3928 2.3335 11.0833 2.3335H2.91667C2.60725 2.3335 2.3105 2.45641 2.09171 2.6752C1.87292 2.894 1.75 3.19074 1.75 3.50016V11.6668C1.75 11.9762 1.87292 12.273 2.09171 12.4918C2.3105 12.7106 2.60725 12.8335 2.91667 12.8335H7.58333"
        stroke="currentColor"
        strokeWidth="1.16667"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.33398 1.1665V3.49984"
        stroke="currentColor"
        strokeWidth="1.16667"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.66602 1.1665V3.49984"
        stroke="currentColor"
        strokeWidth="1.16667"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M1.75 5.8335H12.25"
        stroke="currentColor"
        strokeWidth="1.16667"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.25 9.3335L12.25 12.8335"
        stroke="currentColor"
        strokeWidth="1.16667"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.91602 9.3335L9.91602 12.8335"
        stroke="currentColor"
        strokeWidth="1.16667"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
