import React from 'react';
import { H3 } from "@/components/ui/typography";
import CubesBgComponent from "@/components/ui/cubes-bg-component";

const MainWrapper = ({hasLogo=false, children}: any) => {
  return (
    <div
      className="min-h-screen relative overflow-hidden flex items-center justify-center p-4 bg-background-first dark:bg-background-second">
      {hasLogo && <H3 className="absolute top-7 left-12 z-40">IdeaBoxAI</H3>}
      <CubesBgComponent/>
      <div
        className="w-full max-w-md space-y-8 bg-background-second dark:bg-background-first p-8 rounded-xl shadow-[0_0_10px_rgba(128,128,128,0.3)] z-10">
        {children}
      </div>
    </div>
  );
};

export default MainWrapper;

