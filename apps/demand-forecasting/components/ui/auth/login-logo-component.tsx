import { useTheme } from "next-themes";
import dynamic from "next/dynamic";
import { ComponentType } from "react";

const LoginLogoComponent = () => {
  // Using next/dynamic to avoid hydration errors with dynamically loaded SVG components.
  // This ensures the SVG is only rendered on the client side and prevents mismatches between server-side and client-side rendering.

  const dynamicImport = (path: string): ComponentType<{ className?: string }> =>
    dynamic(async () => await import(`../../../public/images/${path}`));

  const LoginPageLogoLight = dynamicImport("loginPageLogoLight");
  const LoginPageLogoDark = dynamicImport("loginPageLogoDark");

  const { theme } = useTheme();

  return (
    <>{theme === "light" ? <LoginPageLogoLight /> : <LoginPageLogoDark />}</>
  );
};

export default LoginLogoComponent;
