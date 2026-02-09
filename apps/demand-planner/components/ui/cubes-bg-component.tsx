import React, { ComponentType } from "react";
import { useTheme } from "next-themes";
import dynamic from "next/dynamic";

const CubesBgComponent = () => {
  // Using next/dynamic to avoid hydration errors with dynamically loaded SVG components.
  // This ensures the SVG is only rendered on the client side and prevents mismatches between server-side and client-side rendering.

  const dynamicImport = (path: string): ComponentType<{ className: string }> =>
    dynamic(async () => await import(`../../public/images/${path}`));

  const CubesBgTopDarkSvg = dynamicImport("cubesBgTopDarkSvg");
  const CubesBgBottomDarkSvg = dynamicImport("cubesBgBottomDarkSvg");
  const CubesBgTopLightSvg = dynamicImport("cubesBgTopLightSvg");
  const CubesBgBottomLightSvg = dynamicImport("cubesBgBottomLightSvg");

  const topClasses: string = "absolute -top-36 -left-6";
  const bottomClasses: string = "absolute -bottom-56 -right-12";

  const { theme } = useTheme();
  return (
    <>
      {theme === "dark" ? (
        <>
          <CubesBgTopDarkSvg className={topClasses} />
          <CubesBgBottomDarkSvg className={bottomClasses} />
        </>
      ) : (
        <>
          <CubesBgTopLightSvg className={topClasses} />
          <CubesBgBottomLightSvg className={bottomClasses} />
        </>
      )}
    </>
  );
};

export default CubesBgComponent;

