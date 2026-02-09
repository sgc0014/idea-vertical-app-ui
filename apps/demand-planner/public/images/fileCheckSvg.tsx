import { cn } from "@/lib/utils";
import React from "react";

interface FileCheckIconSvgProps extends React.SVGProps<SVGSVGElement> {
  /**
   * If provided, drives both width and height.
   * Can be a number (px) or a string (e.g. "1.5em", "32px").
   */
  size?: number | string;
}

const FileCheckIconSvg: React.FC<FileCheckIconSvgProps> = ({
  size,
  width,
  height,
  className,
  ...props
}) => {
  // If `size` is set, use that for both dims.
  // Otherwise fall back to width/height individually, then default to 24.
  const w = size ?? width ?? 24;
  const h = size ?? height ?? 24;

  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 24 24"
      fill="none"
      preserveAspectRatio="xMidYMid meet"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("text-black dark:text-white", className)}
      {...props}
    >
      <path
        d="M14.5 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V7.5L14.5 2Z"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 2V8H20"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 15L11 17L15 13"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default FileCheckIconSvg;
