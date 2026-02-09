import React from 'react';

interface ObservabilitySvgProps {
  width?: number;
  height?: number;
  className?: string;
}

const ObservabilitySvg = ({ width = 20, height = 20, className }: ObservabilitySvgProps) => {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <g clipPath="url(#clip0_11081_39138)">
        <path
          d="M10.0003 18.3333C14.6027 18.3333 18.3337 14.6023 18.3337 9.99996C18.3337 5.39759 14.6027 1.66663 10.0003 1.66663C5.39795 1.66663 1.66699 5.39759 1.66699 9.99996C1.66699 14.6023 5.39795 18.3333 10.0003 18.3333Z"
          stroke="currentColor"
          strokeWidth="1.38333"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10 4.64075V15.3594"
          stroke="currentColor"
          strokeWidth="1.38333"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.6804 6.24854H8.66092C8.16344 6.24854 7.68633 6.44616 7.33456 6.79793C6.98278 7.14971 6.78516 7.62682 6.78516 8.1243C6.78516 8.62179 6.98278 9.0989 7.33456 9.45067C7.68633 9.80244 8.16344 10.0001 8.66092 10.0001H11.3406C11.8381 10.0001 12.3152 10.1977 12.667 10.5495C13.0187 10.9012 13.2164 11.3784 13.2164 11.8758C13.2164 12.3733 13.0187 12.8504 12.667 13.2022C12.3152 13.554 11.8381 13.7516 11.3406 13.7516H6.78516"
          stroke="currentColor"
          strokeWidth="1.38333"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <defs>
        <clipPath id="clip0_11081_39138">
          <rect width={width} height={height} fill="white" />
        </clipPath>
      </defs>
    </svg>
  );
};

export default ObservabilitySvg; 