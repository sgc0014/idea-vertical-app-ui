import * as React from 'react';

interface CalendarSvgProps extends React.SVGProps<SVGSVGElement> {
  color?: string;
}

const CalendarSvg: React.FC<CalendarSvgProps> = ({ color = 'currentColor', ...props }) => (
  <svg width="17" height="17" viewBox="0 0 17 17" fill="none" xmlns="http://www.w3.org/2000/svg" {...props}>
    <path d="M13.4831 3.41699H4.14974C3.41336 3.41699 2.81641 4.01395 2.81641 4.75033V14.0837C2.81641 14.82 3.41336 15.417 4.14974 15.417H13.4831C14.2195 15.417 14.8164 14.82 14.8164 14.0837V4.75033C14.8164 4.01395 14.2195 3.41699 13.4831 3.41699Z" stroke={color} strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M11.4831 2.08301V4.74967" stroke={color} strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M6.14972 2.08301V4.74967" stroke={color} strokeLinecap="round" strokeLinejoin="round"/>
    <path d="M2.81641 7.41699H14.8164" stroke={color} strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
);

export default CalendarSvg; 