import { ThemeProvider } from "@/components/theme-provider";
import { Toaster } from "@/components/ui/toaster";
import { Inter } from "next/font/google";
import { AuthProvider } from "@/contexts/oauth-context";
import { AlertProvider } from "@/contexts/alert-context";
import { usePathname } from "next/navigation";
import { DocumentationPanelProvider } from "@workspace/ui/context/documentation-panel-context";
import { I18nProvider } from "@workspace/ui/context/i18n-provider";
import teluguTranslations from "@/pages/dashboard/telugu.json";

const inter = Inter({ subsets: ["latin", "latin-ext"] });

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isAuth = pathname?.startsWith("/auth");
  return (
    <div className={`${inter.className} antialiased`}>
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
              <I18nProvider
                resources={{
                  te: { translation: teluguTranslations },
                  en: { translation: {} },
                }}
              >
                <DocumentationPanelProvider>
                  {children}
                </DocumentationPanelProvider>
              </I18nProvider>
            </AlertProvider>
            <Toaster />
          </AuthProvider>
        )}
      </ThemeProvider>
    </div>
  );
}
