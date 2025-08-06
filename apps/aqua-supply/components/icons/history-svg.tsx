import { SVGProps } from "react";

export default function HistorySvg(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      {...props}
    >
      <path
        d="M2.5 2.5V6.66667H6.66667"
        stroke="currentColor"
        strokeWidth="1.33"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.54167 10.835C2.72625 12.5065 3.46725 14.0675 4.64565 15.2672C5.82405 16.467 7.37148 17.2359 9.03941 17.4504C10.7073 17.665 12.399 17.3128 13.8427 16.4503C15.2864 15.5879 16.3983 14.2653 17 12.6949C17.6016 11.1246 17.658 9.39755 17.1601 7.79126C16.6622 6.18498 15.639 4.79263 14.2546 3.83782C12.8703 2.88302 11.2052 2.42116 9.52686 2.52643C7.84848 2.63171 6.25418 3.29799 5 4.41829L2.5 6.66829"
        stroke="currentColor"
        strokeWidth="1.33"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 5.83203V9.9987L13.3333 11.6654"
        stroke="currentColor"
        strokeWidth="1.33"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
} 