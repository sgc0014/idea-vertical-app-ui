"use client";

import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toaster";
import { AuthProvider } from "@/contexts/oauth-context";
import { ForecastProvider } from "@/contexts/forecast-context";
import { useRouter } from "next/router";
import { AlertProvider } from "@/contexts/alert-context";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const router = useRouter();
  const isAuth = router.pathname?.startsWith("/auth");
  return (
    <div className="antialiased">
      <ThemeProvider
        attribute="class"
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
      >
        {isAuth ? (
          <>
            {children}
            <Toaster />
          </>
        ) : (
          <AuthProvider>
            <AlertProvider>
              <ForecastProvider>{children}</ForecastProvider>
            </AlertProvider>
            <Toaster />
          </AuthProvider>
        )}
      </ThemeProvider>
    </div>
  );
}
