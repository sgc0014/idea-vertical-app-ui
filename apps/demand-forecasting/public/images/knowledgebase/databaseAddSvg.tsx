import * as React from 'react';

interface DatabaseAddSvgProps extends React.SVGProps<SVGSVGElement> {
  color?: string;
}

const DatabaseAddSvg: React.FC<DatabaseAddSvgProps> = ({ color = 'currentColor', ...props }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
    <path d="M10 6.66602C14.1421 6.66602 17.5 5.54673 17.5 4.16602C17.5 2.7853 14.1421 1.66602 10 1.66602C5.85786 1.66602 2.5 2.7853 2.5 4.16602C2.5 5.54673 5.85786 6.66602 10 6.66602Z" stroke={color} strokeWidth="1.67" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M2.5 10C2.5 10.9833 4.19167 11.8333 6.66667 12.25" stroke={color} strokeWidth="1.67" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M17.5 4.16602V7.91602" stroke={color} strokeWidth="1.67" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M2.5 4.16602V15.8327C2.5 17.0243 4.975 18.0243 8.33333 18.2743" stroke={color} strokeWidth="1.67" strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M14.1977 11.6699V18.2745M10.8954 14.9722H17.5" stroke={color} strokeWidth="1.67" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

export default DatabaseAddSvg; 