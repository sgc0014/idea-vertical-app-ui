import { cn } from "@/lib/utils"
import React from "react"

interface MultiAgentSvgProps extends React.SVGProps<SVGSVGElement> {
  size?: number | string
}

const MultiAgentSvg: React.FC<MultiAgentSvgProps> = ({
  size,
  width,
  height,
  className = "",
  ...props
}) => {

 const w = typeof size === "number" ? size : width;
  const h =
    typeof size === "number"
      ? +(size * (25 / 24)).toFixed(2)     
      : height;

  return (
    <svg
      viewBox="0 0 24 25"
      fill="none"
      width={w}
      height={h}
      preserveAspectRatio="xMidYMid meet"
      className={cn("text-black dark:text-white", className)}
      {...props}
    >
      <path
        d="M21.8409 7.0158C21.4075 5.24609 20.0119 3.94242 18.1619 3.94232H5.16187C2.67658 3.94232 0.661865 5.91843 0.661865 8.35607V13.2602C0.661865 15.3349 1.83688 16.8329 3.47637 17.1132"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <rect
        x="2.75"
        y="6.25"
        width="20.5"
        height="12.5"
        rx="3.75"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M10.1295 12.5C10.1295 13.7029 9.43299 14.678 8.57379 14.678C7.71459 14.678 7.01807 13.7029 7.01807 12.5C7.01807 12.1652 7.07202 11.8481 7.16841 11.5647C7.23195 11.7469 7.40531 11.8777 7.60921 11.8777C7.86698 11.8777 8.07593 11.6687 8.07593 11.411C8.07593 11.1532 7.86698 10.9443 7.60921 10.9443C7.56065 10.9443 7.51381 10.9517 7.46978 10.9655C7.75162 10.5681 8.14218 10.322 8.57379 10.322C9.43299 10.322 10.1295 11.2971 10.1295 12.5Z"
        fill="currentColor"
      />
      <path
        d="M19.113 12.5C19.113 13.7029 18.4165 14.678 17.5573 14.678C16.6981 14.678 16.0016 13.7029 16.0016 12.5C16.0016 12.1653 16.0555 11.8482 16.1519 11.5648C16.2155 11.747 16.3888 11.8777 16.5927 11.8777C16.8504 11.8777 17.0594 11.6687 17.0594 11.411C17.0594 11.1532 16.8504 10.9443 16.5927 10.9443C16.5441 10.9443 16.4973 10.9517 16.4533 10.9654C16.7352 10.568 17.1257 10.322 17.5573 10.322C18.4165 10.322 19.113 11.2971 19.113 12.5Z"
        fill="currentColor"
      />
    </svg>
  )
}

export default MultiAgentSvg
