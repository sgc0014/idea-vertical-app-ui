import { cn } from '@/lib/utils';
import React from 'react';

const StructuredDataSvg = ({ width = '20', height = '21', className = '', ...props }) => {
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
        d="M19 4.17969C19 5.83654 14.9706 7.17969 10 7.17969C5.02944 7.17969 1 5.83654 1 4.17969M19 4.17969C19 2.52283 14.9706 1.17969 10 1.17969C5.02944 1.17969 1 2.52283 1 4.17969M19 4.17969V18.1797C19 19.8397 15 21.1797 10 21.1797C5 21.1797 1 19.8397 1 18.1797V4.17969M19 11.1797C19 12.8397 15 14.1797 10 14.1797C5 14.1797 1 12.8397 1 11.1797"
        stroke="url(#paint0_linear_7870_50303)"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
      <defs>
        <linearGradient
          id="paint0_linear_7870_50303"
          x1="1"
          y1="1.17969"
          x2="22.218"
          y2="5.54763"
          gradientUnits="userSpaceOnUse"
        >
          <stop stop-color="#4E22FF" />
          <stop offset="1" stop-color="#1BCCFE" />
        </linearGradient>
      </defs>
    </svg>
  );
};

export default StructuredDataSvg;
