import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import Link from 'next/link';
import { Skeleton } from './ui/skeleton';
import { ReactNode } from 'react';

export function Breadcrumbs({
  routes,
  ...props
}: React.ComponentProps<typeof Breadcrumb> & {
  routes?: { name: string | ReactNode; href: string; isLoading?: boolean; onClick?: () => void }[];
}) {
  return (
    <Breadcrumb {...props}>
      <BreadcrumbList>
        {routes?.map((route, index) => {
          if (index === routes.length - 1) {
            return (
              <BreadcrumbItem key={index}>
                <BreadcrumbPage>
                  {route.isLoading ? (
                    <Skeleton className="h-4 w-56 bg-gray-200" />
                  ) : (
                    <span className="text-sm font-normal leading-tight text-text">
                      {route.name}
                    </span>
                  )}
                </BreadcrumbPage>
              </BreadcrumbItem>
            );
          }
          return (
            <BreadcrumbItem key={index}>
              {route.isLoading ? (
                <Skeleton className="h-4 w-56 bg-gray-200" />
              ) : route.onClick ? (
                <a
                  href={route.href}
                  onClick={e => {
                    e.preventDefault();
                    if (route.onClick) route.onClick();
                  }}
                  className="cursor-pointer text-primary hover:underline"
                >
                  {route.name}
                </a>
              ) : (
                <Link href={route.href}>{route.name}</Link>
              )}
              <BreadcrumbSeparator />
            </BreadcrumbItem>
          );
        })}
      </BreadcrumbList>
    </Breadcrumb>
  );
}
