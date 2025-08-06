import { ArrowRight } from 'lucide-react';
import LogoSvg from '../../../public/images/logoSvg';
import { Button } from '../ui/button';
import { Header } from '../ui/header';
import { useRouter } from 'next/router';
import { useGetAgent } from '@/hooks/data-fetching/useAgent';
import { getAuthToken } from '@/lib/http-client';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useState, useEffect } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';

export default function ShareLayout({
  children,
  agentId,
  sharedInfo,
}: {
  children: React.ReactNode;
  agentId: string | null;
  sharedInfo?: { created_by: string; last_update: string; profile_image_url: string };
}) {
  const router = useRouter();
  const [showAlert, setShowAlert] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const { data: agentData, isLoading } = useGetAgent(agentId || '');

  useEffect(() => {
    setIsAuthenticated(!!getAuthToken());
  }, []);

  const redirectToLogin = () => {
    // This will redirect to the login page with the current path as a callback URL
    // so that after login, the user can be redirected back to this page.
    router.push(`/auth/login?callbackUrl=${encodeURIComponent(router.asPath)}`);
  };

  const goToAgent = () => {
    if (agentData?.data) {
      router.push(`/dashboard/agents/${agentId}/chat/`);
    } else {
      setShowAlert(true);
    }
  };

  return (
    <div>
      <div className="min-h-screen flex w-full ">
        <div className="flex flex-col h-screen w-full overflow-hidden ">
          {/* Header - Full width with higher z-index */}
          <div className="z-20 relative">
            <Header
              start={
                <div className="flex items-center gap-4">
                  <Link href="/">
                    <LogoSvg />
                  </Link>
                  <div>
                    <Popover>
                      <PopoverTrigger asChild className="z-50">
                        <div className="flex gap-3 px-3 py-2 items-center rounded-md bg-gray-200 hover:cursor-pointer">
                          <Avatar className="rounded-full w-7 h-7">
                            <AvatarImage src={sharedInfo?.profile_image_url} />
                            <AvatarFallback>
                              {sharedInfo?.created_by?.slice(0, 1).toUpperCase()}
                            </AvatarFallback>
                          </Avatar>

                          <ChevronDown className="h-4 w-4" />
                        </div>
                      </PopoverTrigger>

                      <PopoverContent className="w-[199px] shadow-soft-1 bg-transparent border-none  ml-[4.5rem] !p-0 ">
                        <div className="bg-popover text-popover-foreground rounded-lg shadow-md p-4">
                          <p className="text-sm text-gray-600 font-medium  mb-1">Created by</p>
                          <p className="text-sm  font-medium mb-1">{sharedInfo?.created_by}</p>
                          <hr className="mb-1" />
                          <p className="text-sm text-gray-600 font-medium  mb-1">Last updated</p>
                          <p className="text-sm  font-medium">{sharedInfo?.last_update}</p>
                        </div>
                      </PopoverContent>
                    </Popover>
                  </div>
                </div>
              }
              end={
                <div>
                  {!isAuthenticated ? (
                    <Button onClick={redirectToLogin}>Login</Button>
                  ) : (
                    <Button variant={'ghost'} onClick={goToAgent} disabled={!agentId || isLoading}>
                      Go to Agent <ArrowRight />
                    </Button>
                  )}
                </div>
              }
            />
          </div>
          {children}
        </div>
      </div>

      <AlertDialog open={showAlert} onOpenChange={setShowAlert}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-gray-400">Agent Not Found</AlertDialogTitle>
            <AlertDialogDescription>
              The agent you&apos;re trying to access no longer exists or you don&apos;t have
              permission to view it.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setShowAlert(false)}>Close</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
