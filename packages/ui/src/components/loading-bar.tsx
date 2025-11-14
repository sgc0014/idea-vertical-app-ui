import { useLoadingProgress } from "../hooks/use-loading";
import { cn } from "@/lib/utils";

interface LoadingBarProps {
  loading: boolean;
  className?: string;
  endProgress?: number;
}

const LoadingBar = ({ loading, className, endProgress }: LoadingBarProps) => {
  const progress = useLoadingProgress(loading);

  return (
    <div
      className={cn("relative items-center justify-center h-2 mt-6", className)}
    >
      <div className="absolute bg-gray-100 h-2 w-full rounded-lg" />
      <div
        className={`absolute bg-primary h-2 rounded-lg`}
        style={{
          width: `${endProgress ? progress * (endProgress / 100) : progress}%`,
          transition: "width 0.2s ease-in-out",
        }}
      />
    </div>
  );
};

export default LoadingBar;
