import { cn } from "@/lib/utils";

const BugSvg = ({ width = 16, height = 16, className = "", ...props }) => {
  return (
    <svg width={width} height={height} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg" className={cn("text-black dark:text-white", className)} {...props}>
    <path d="M10.6666 6.66667C10.6666 5.19391 9.47268 4 7.99992 4C6.52716 4 5.33325 5.19391 5.33325 6.66667V10.6667C5.33325 12.1394 6.52716 13.3333 7.99992 13.3333C9.47268 13.3333 10.6666 12.1394 10.6666 10.6667V6.66667Z" stroke="#111827" stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M12.6667 4.66699L10.6667 6.00033" stroke={"currentColor"} stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M3.33325 4.66699L5.33325 6.00033" stroke={"currentColor"} stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M12.6667 12.6663L10.6667 11.333" stroke={"currentColor"} stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M3.33325 12.6663L5.33325 11.333" stroke={"currentColor"} stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M13.3334 8.66699H10.6667" stroke={"currentColor"} stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M2.66663 8.66699H5.33329" stroke={"currentColor"} stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M6.66663 2.66699L7.33329 4.00033" stroke={"currentColor"} stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M9.33341 2.66699L8.66675 4.00033" stroke={"currentColor"} stroke-width="1.16667" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>
    
  );
};

export default BugSvg; 