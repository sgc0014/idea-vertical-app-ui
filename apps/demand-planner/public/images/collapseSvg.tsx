import { cn } from "@/lib/utils";

const CollapseSvg = ({ width = 16, height = 16, className = "", ...props }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox="0 0 16 17"
      fill="none"
      className={cn("text-black dark:text-white", className)}
      {...props}
    >
      <path
        d="M2.66602 9.44141H6.66602V13.4414"
        stroke="currentColor"
        strokeWidth="1.67"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13.334 6.77734H9.33398V2.77734"
        stroke="currentColor"
        strokeWidth="1.67"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9.33398 6.77604L14.0007 2.10938"
        stroke="currentColor"
        strokeWidth="1.67"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2 14.1081L6.66667 9.44141"
        stroke="currentColor"
        strokeWidth="1.67"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default CollapseSvg;
