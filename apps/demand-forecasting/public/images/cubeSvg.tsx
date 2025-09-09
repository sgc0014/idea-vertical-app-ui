import { cn } from "@/lib/utils";

const CubeSvg = ({ width = 16, height = 16, className = "", ...props }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox="0 0 16 16"
      fill="none"
      className={cn("text-black dark:text-white", className)}
      {...props}
    >
      <path d="M13.3333 11.3346V4.66797C13.3329 4.4411 13.2645 4.22015 13.1381 4.03592C13.0117 3.85169 12.8332 3.71302 12.6266 3.63464L8.62665 2.03464C8.43776 1.96536 8.23273 1.92969 8.02665 1.92969C7.82058 1.92969 7.61555 1.96536 7.42665 2.03464L3.42665 3.63464C3.22011 3.71302 3.04159 3.85169 2.91519 4.03592C2.78879 4.22015 2.72044 4.4411 2.72 4.66797V11.3346C2.72044 11.5615 2.78879 11.7825 2.91519 11.9667C3.04159 12.1509 3.22011 12.2896 3.42665 12.368L7.42665 13.968C7.61555 14.0373 7.82058 14.073 8.02665 14.073C8.23273 14.073 8.43776 14.0373 8.62665 13.968L12.6266 12.368C12.8332 12.2896 13.0117 12.1509 13.1381 11.9667C13.2645 11.7825 13.3329 11.5615 13.3333 11.3346Z" stroke="currentColor" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M2.91998 4.01953L7.99998 6.6662L13.08 4.01953" stroke="currentColor" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M8 14.1333V6.66797" stroke="currentColor" strokeWidth="1.33333" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
};

export default CubeSvg; 