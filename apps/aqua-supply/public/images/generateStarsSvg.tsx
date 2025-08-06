import React from "react";

interface GenerateStarsSvgProps extends React.SVGProps<SVGSVGElement> {
  width?: number | string;
  height?: number | string;
}

const GenerateStarsSvg: React.FC<GenerateStarsSvgProps> = ({ width = 20, height = 20, ...props }) => {
  return (
    <svg width={width} height={height} viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
      <g clipPath="url(#clip0_3353_36652)">
        <path
          d="M15.8335 0.835938L14.7835 3.1276L12.5002 4.16927L14.7835 5.21927L15.8335 7.5026L16.8752 5.21927L19.1668 4.16927L16.8752 3.1276M7.50016 3.33594L5.41683 7.91927L0.833496 10.0026L5.41683 12.0859L7.50016 16.6693L9.5835 12.0859L14.1668 10.0026L9.5835 7.91927M15.8335 12.5026L14.7835 14.7859L12.5002 15.8359L14.7835 16.8776L15.8335 19.1693L16.8752 16.8776L19.1668 15.8359L16.8752 14.7859"
          fill="url(#paint0_linear_3353_36652)"
        />
      </g>
      <defs>
        <linearGradient id="paint0_linear_3353_36652" x1="6.50017" y1="-5.99738" x2="17.7572" y2="11.9367" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4E22FF" />
          <stop offset="1" stopColor="#1BCCFE" />
        </linearGradient>
        <clipPath id="clip0_3353_36652">
          <rect width="20" height="20" fill="white" />
        </clipPath>
      </defs>
    </svg>
  );
};

export default GenerateStarsSvg;
