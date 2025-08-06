import React from "react"
import { cn } from "@/lib/utils"

export interface LockIconProps extends React.SVGProps<SVGSVGElement> {
  /** width in any CSS unit (number ⇒ px) */
  width?: number | string
  /** height in any CSS unit (number ⇒ px) */
  height?: number | string
}

const LockIconSvg: React.FC<LockIconProps> = ({
  width = 24,
  height = 24,
  className = "",
  ...props
}) => (
  <svg
    width={width}
    height={height}
    viewBox="0 0 24 24"
    fill="none"
    preserveAspectRatio="xMidYMid meet"
    xmlns="http://www.w3.org/2000/svg"
    className={cn("text-black dark:text-white", className)}
    {...props}
  >
    <path
      d="M8 11V6.75C8 4.67893 9.67893 3 11.75 3C13.8211 3 15.5 4.67893 15.5 6.75V11M6.5 21H17C18.1046 21 19 20.1046 19 19V13C19 11.8954 18.1046 11 17 11H6.5C5.39543 11 4.5 11.8954 4.5 13V19C4.5 20.1046 5.39543 21 6.5 21Z"
      stroke="currentColor"
      strokeWidth={1.44}
      strokeLinecap="round"
    />
  </svg>
)

export default LockIconSvg
