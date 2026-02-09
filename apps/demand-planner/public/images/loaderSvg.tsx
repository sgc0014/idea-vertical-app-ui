import React from "react";
import { useTheme } from "next-themes";

interface Props {
  size?: number;
  strokeWidth?: number;
}

const LoaderSvg: React.FC<Props> = ({size = 48, strokeWidth = 10}) => {
  const { theme } = useTheme();
  return (
    <svg
      viewBox="0 0 100 100"
      style={{width: size, height: size}}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Simple Gradient Ring"
      className="animate-spin"
    >
      <defs>
        {theme === "dark" ? (
          <linearGradient id="myGradient" x1="0%" y1="0%" x2="100%" y2="90%">
            <stop offset="0%" stopColor="#1CC7FE"/>
            <stop offset="100%" stopColor="#1CC7FE00"/>
          </linearGradient>
        ) : (
          <linearGradient id="myGradient" x1="0%" y1="0%" x2="100%" y2="90%">
            <stop offset="0%" stopColor="#3541ed"/>
            <stop offset="100%" stopColor="#3541ed00"/>
          </linearGradient>
        )}
      </defs>
      <circle
        cx="50"
        cy="50"
        r="40"
        fill="none"
        stroke="url(#myGradient)"
        strokeWidth={strokeWidth}
      />
    </svg>
  );
};

export default LoaderSvg;

