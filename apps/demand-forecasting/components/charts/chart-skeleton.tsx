import React from 'react';

export const ChartSkeleton = () => {
    return (
        <div className="relative p-1 h-full">
            <div className="border border-gray-200 rounded-lg overflow-hidden relative p-6">
                {/* Chart Area */}
                <div className="relative h-[400px]">
                    {/* Horizontal Bars */}
                    <div className="absolute inset-0 flex flex-col justify-around">
                        {[1, 2, 3, 4, 5, 6].map((i) => (
                            <div key={i} className="h-12 flex items-center gap-4">
                                <div className="w-24 h-5 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
                                <div 
                                    className="flex-1 h-8 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" 
                                    style={{ 
                                        width: `${Math.random() * 60 + 20}%`,
                                        animationDelay: `${i * 0.1}s`
                                    }} 
                                />
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}; 