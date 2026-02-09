import React from 'react';

const YahooSvg = ({width = "16", height = "16", ...props}) => {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={width} height={height} viewBox="0 0 16 16" fill="none" {...props}>
      <path
        d="M7.00004 5.06313L5.44004 8.80312L3.90004 5.06313H1.33337L4.19337 11.4898L3.16671 13.8031H5.66671L9.49337 5.06313H7.00004ZM10 8.48979C9.08671 8.48979 8.39337 9.18313 8.39337 10.0031C8.39337 10.7831 9.06004 11.4431 9.95337 11.4431C10.88 11.4431 11.5734 10.7565 11.5734 9.93646C11.5734 9.12979 10.9067 8.48979 10 8.48979ZM11.8134 2.20312L9.26004 7.92979H12.1134L14.6667 2.20312H11.8134Z"
        fill="currentColor"/>
    </svg>
  );
};

export default YahooSvg;