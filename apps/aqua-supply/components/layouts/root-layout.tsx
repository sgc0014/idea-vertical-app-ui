import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/toaster';
import { Inter } from 'next/font/google';
import { AuthProvider } from '@/contexts/oauth-context';
import { AlertProvider } from '@/contexts/alert-context';
import { usePathname } from 'next/navigation';

const inter = Inter({ subsets: ['latin', 'latin-ext'] });

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const isAuth = pathname?.startsWith('/auth');
  return (
    <div className={`${inter.className} antialiased`}>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem disableTransitionOnChange>
        {isAuth ? (
          <>
            {children}
            <Toaster />
          </>
        ) : (
          <AuthProvider>
            <AlertProvider>
              {children}
            </AlertProvider>
            <Toaster />
          </AuthProvider>
        )}
      </ThemeProvider>
    </div>
  );
}
