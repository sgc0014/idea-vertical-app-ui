import { Skeleton } from "../ui/skeleton";

export const ChatSkeleton = () => {
  return (
    <div className="flex flex-col h-full overflow-hidden pb-6 w-full ml-4 justify-center bg-white dark:bg-background rounded-2xl border border-gray-200">
      <div className={"flex-1 overflow-y-auto mb-4 scroll-contain"}>
        <div className="max-w-3xl xl:max-w-[800px] 2xl:max-w-6xl mx-auto p-5 px-0">
          <div className="flex flex-col gap-7">
            {[1, 2, 3].map((index) => (
              <div key={index} className="flex flex-col gap-4">
                <div className="flex gap-4 items-start">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-24" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </div>
                </div>
                <div className="flex gap-4 items-start">
                  <Skeleton className="h-8 w-8 rounded-full" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-24" />
                    <div className="space-y-2">
                      <Skeleton className="h-4 w-2/3" />
                      <Skeleton className="h-4 w-3/4" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
