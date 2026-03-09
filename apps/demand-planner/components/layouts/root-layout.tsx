"use client";

import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toaster";
import { Inter } from "next/font/google";
import { AuthProvider } from "@/contexts/oauth-context";
import { AuthTokenRefresher } from "@/components/auth-token-refresher";
import { useRouter } from "next/router";
import { useIdleTimeout } from "@/hooks/useIdleTimeout";
import { DocumentationPanelProvider } from "@workspace/ui/context/documentation-panel-context";

const inter = Inter({ subsets: ["latin", "latin-ext"] });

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
    <div className={`${inter.className} antialiased`}>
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
            <DocumentationPanelProvider>
              {children}
            </DocumentationPanelProvider>
            <Toaster />
          </AuthProvider>
        )}
      </ThemeProvider>
    </div>
  );
}
