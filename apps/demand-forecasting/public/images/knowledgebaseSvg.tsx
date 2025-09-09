import { cn } from "@/lib/utils";

const KnowledgebaseSvg = ({ width = 20, height = 20, className = "", ...props }) => {
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn("text-black dark:text-white", className)}
      {...props}
    >
      <path
        d="M3.33301 18.3307H14.9997C15.4417 18.3307 15.8656 18.1551 16.1782 17.8426C16.4907 17.53 16.6663 17.1061 16.6663 16.6641V6.2474L12.083 1.66406H4.99967C4.55765 1.66406 4.13372 1.83966 3.82116 2.15222C3.5086 2.46478 3.33301 2.8887 3.33301 3.33073V5.83073"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M11.667 1.66406V6.66406H16.667" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M4.16699 14.1641C4.4953 14.1641 4.82039 14.0994 5.1237 13.9738C5.42701 13.8481 5.70261 13.664 5.93476 13.4318C6.16691 13.1997 6.35105 12.9241 6.47669 12.6208C6.60233 12.3175 6.66699 11.9924 6.66699 11.6641C6.66699 11.3358 6.60233 11.0107 6.47669 10.7074C6.35105 10.404 6.16691 10.1284 5.93476 9.8963C5.70261 9.66415 5.42701 9.48 5.1237 9.35436C4.82039 9.22873 4.4953 9.16406 4.16699 9.16406C3.50395 9.16406 2.86807 9.42745 2.39923 9.8963C1.93038 10.3651 1.66699 11.001 1.66699 11.6641C1.66699 12.3271 1.93038 12.963 2.39923 13.4318C2.86807 13.9007 3.50395 14.1641 4.16699 14.1641Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M7.5 15L6.25 13.75" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};

export default KnowledgebaseSvg;
