"use client";

import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/contexts/oauth-context";
import { ForecastProvider } from "@/contexts/forecast-context";
import { useRouter } from "next/router";
import { AlertProvider } from "@/contexts/alert-context";
import { DocumentationPanelProvider } from "@workspace/ui/context/documentation-panel-context";
import { AuthTokenRefresher } from "@/components/auth-token-refresher";
import { useIdleTimeout } from "@/hooks/useIdleTimeout";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const isAuth = router.pathname?.startsWith("/auth");

  // Only enable idle timeout when authenticated (not on auth pages)
  useIdleTimeout(20, !isAuth);

  return (
    <div className="antialiased">
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
      >
        <AuthTokenRefresher />
        {isAuth ? (
          <>
            {children}
            <Toaster />
          </>
        ) : (
          <AuthProvider>
            <AlertProvider>
              <DocumentationPanelProvider>
                <ForecastProvider>{children}</ForecastProvider>
              </DocumentationPanelProvider>
            </AlertProvider>
            <Toaster />
          </AuthProvider>
        )}
      </ThemeProvider>
    </div>
  );
}
