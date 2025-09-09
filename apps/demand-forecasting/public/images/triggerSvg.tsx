import { cn } from "@/lib/utils";

const TriggerSvg = ({ width = 17, height = 16, className = "", ...props }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox="0 0 17 16"
      fill="none"
      className={cn("text-black dark:text-white", className)}
      {...props}
    >
      <path 
        d="M8.99909 2.3814C9.03842 2.04607 8.64442 1.8634 8.44242 2.12274L3.24109 8.79807C3.06909 9.01807 3.21575 9.35274 3.48375 9.35274H8.14242C8.33242 9.35274 8.47975 9.53074 8.45575 9.73274L8.00242 13.6194C7.96242 13.9541 8.35575 14.1367 8.55842 13.8774L13.7598 7.20207C13.9318 6.98207 13.7851 6.6474 13.5171 6.6474H8.85842C8.66842 6.6474 8.52109 6.4694 8.54509 6.2674L8.99909 2.3814Z" 
        stroke="#6B7280" 
        strokeLinecap="round" 
        strokeLinejoin="round"
      />
    </svg>
  );
};

export default TriggerSvg;