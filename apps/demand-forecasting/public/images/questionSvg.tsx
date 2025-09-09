import { cn } from "@/lib/utils";
import React from "react";

interface QuestionIconSvgProps extends React.SVGProps<SVGSVGElement> {
  /**
   * If provided, drives both width and height.
   * Can be a number (px) or a string (e.g. "1.5em", "32px").
   */
  size?: number | string;
}

const QuestionIconSvg: React.FC<QuestionIconSvgProps> = ({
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
        d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M9 9.05373C9 7.36807 10.3681 6 12.0537 6C13.7394 6 15.1075 7.36807 15.1075 9.05373C15.1075 10.0554 14.625 10.9409 13.886 11.4967C13.3729 11.8815 12.0537 12.7182 12.0537 14.5504"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M12.0537 17.5504V17.557"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default QuestionIconSvg;
