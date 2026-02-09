import * as React from 'react';

interface UnstructuredSvgProps extends React.SVGProps<SVGSVGElement> {
  color?: string;
}

const UnstructuredSVG: React.FC<UnstructuredSvgProps> = ({ color = 'currentColor', ...props }) => (
 <svg width="14" height="15" viewBox="0 0 14 15" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
<path d="M9.04167 2.21875H2.91667C2.60725 2.21875 2.3105 2.34167 2.09171 2.56046C1.87292 2.77925 1.75 3.076 1.75 3.38542V11.5521C1.75 12.1938 2.275 12.7188 2.91667 12.7188H11.0833C11.3928 12.7188 11.6895 12.5958 11.9083 12.377C12.1271 12.1582 12.25 11.8615 12.25 11.5521V5.42708L9.04167 2.21875Z" stroke="#D1D5D8" stroke-width="1.33" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M8.75 2.21875V5.71875H12.25" stroke={color} stroke-width="1.33" stroke-linecap="round" stroke-linejoin="round"/>
</svg>

);

export default UnstructuredSVG; 