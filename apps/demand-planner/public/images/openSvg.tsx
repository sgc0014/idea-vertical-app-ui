import { cn } from "@/lib/utils";

const OpenSvg = ({ width = 16, height = 16, className = "", ...props }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox="0 0 16 16"
      fill="none"
      className={cn("text-black dark:text-white", className)}
      {...props}
    >
      <path
        d="M4.66602 11.3327L11.3327 4.66602"
        stroke="currentColor"
        strokeWidth="1.33"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4.66602 4.66602H11.3327V11.3327"
        stroke="currentColor"
        strokeWidth="1.33"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default OpenSvg;
