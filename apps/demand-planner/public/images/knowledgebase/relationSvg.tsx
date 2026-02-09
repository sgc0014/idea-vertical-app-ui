import * as React from 'react';

interface RelationSvgProps extends React.SVGProps<SVGSVGElement> {
  color?: string;
}

const RelationSvg: React.FC<RelationSvgProps> = ({ color = 'currentColor', ...props }) => (
  <svg width="17" height="17" viewBox="0 0 17 17" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
    <path d="M8.02393 10.75C9.1285 10.75 10.0239 9.85457 10.0239 8.75C10.0239 7.64543 9.1285 6.75 8.02393 6.75C6.91936 6.75 6.02393 7.64543 6.02393 8.75C6.02393 9.85457 6.91936 10.75 8.02393 10.75Z" stroke={color} strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M2.02393 8.75H6.02393" stroke={color} strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M10.0239 8.75H14.0239" stroke={color} strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

export default RelationSvg; 