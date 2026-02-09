import React from 'react';

const PlusSvg = ({width = "16", height = "16", className = "", ...props}) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 20 20" fill="currentColor" className={className} {...props}>
      <path
        fillRule="evenodd"
        d="M10 4a.75.75 0 01.75.75v4.5h4.5a.75.75 0 010 1.5h-4.5v4.5a.75.75 0 01-1.5 0v-4.5h-4.5a.75.75 0 010-1.5h4.5v-4.5A.75.75 0 0110 4z"
        clipRule="evenodd"
      />
    </svg>
  );
};

export default PlusSvg;