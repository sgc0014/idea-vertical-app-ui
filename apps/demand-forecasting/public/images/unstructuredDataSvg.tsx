import { cn } from '@/lib/utils';
import React from 'react';

const UnstructuredDataSvg = ({ width = '20', height = '23', className = '', ...props }) => {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 20 23"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn('text-black dark:text-white', className)}
      {...props}
    >
      <path
        d="M13 1.17969V7.17969H19M13.5 1.17969H3C2.46957 1.17969 1.96086 1.3904 1.58579 1.76547C1.21071 2.14055 1 2.64925 1 3.17969V17.1797C1 18.2797 1.9 19.1797 3 19.1797H17C17.5304 19.1797 18.0391 18.969 18.4142 18.5939C18.7893 18.2188 19 17.7101 19 17.1797V6.67969L13.5 1.17969Z"
        stroke="url(#paint0_linear_7870_50224)"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <defs>
        <linearGradient
          id="paint0_linear_7870_50224"
          x1="1"
          y1="1.17969"
          x2="22.0176"
          y2="5.98711"
          gradientUnits="userSpaceOnUse"
        >
          <stop stop-color="#4E22FF" />
          <stop offset="1" stop-color="#1BCCFE" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export default UnstructuredDataSvg;
