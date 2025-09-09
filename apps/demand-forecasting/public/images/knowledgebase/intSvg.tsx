import * as React from 'react';

interface IntSvgProps extends React.SVGProps<SVGSVGElement> {
  color?: string;
}

const IntSvg: React.FC<IntSvgProps> = ({ color = 'currentColor', ...props }) => (
  <svg width="17" height="17" viewBox="0 0 17 17" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
    <path d="M3.10205 5.20605H4.05443V11.8727M4.05443 11.8727H3.10205M4.05443 11.8727H5.00681M5.95919 5.20605H9.76872V8.53939H6.43538V11.8727H10.2449M11.1973 5.20605H14.5306V8.53939M14.5306 8.53939H11.6735M14.5306 8.53939V11.8727H11.1973" stroke={color}/>
  </svg>
);

export default IntSvg; 