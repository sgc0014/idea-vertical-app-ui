import React, { createContext, useContext, ReactNode, useMemo } from "react";
import { useAccountDetails, Role } from "@/hooks/data-fetching/useAccount";
import {
  hasPermission as checkPermissionUtil,
  hasAnyPermission as checkAnyPermissionUtil,
  hasAllPermissions as checkAllPermissionsUtil,
} from "@/utils/rbac-utils";

interface RBACContextType {
  roles: Role[] | undefined;
  isLoading: boolean;
  hasPermission: (resource: string, action: string) => boolean;
  hasAnyPermission: (resource: string, actions: string[]) => boolean;
  hasAllPermissions: (resource: string, actions: string[]) => boolean;
}

const RBACContext = createContext<RBACContextType>({
  roles: undefined,
  isLoading: false,
  hasPermission: () => false,
  hasAnyPermission: () => false,
  hasAllPermissions: () => false,
});

export const useRBAC = (): RBACContextType => {
  return useContext(RBACContext);
};

interface RBACProviderProps {
  children: ReactNode;
}

export const RBACProvider: React.FC<RBACProviderProps> = ({ children }) => {
  const { data: accountData, isLoading } = useAccountDetails();
  const roles = accountData?.data?.access_configs;

  const hasPermission = useMemo(
    () => (resource: string, action: string) =>
      checkPermissionUtil(roles, resource, action),
    [roles]
  );

  const hasAnyPermission = useMemo(
    () => (resource: string, actions: string[]) =>
      checkAnyPermissionUtil(roles, resource, actions),
    [roles]
  );

  const hasAllPermissions = useMemo(
    () => (resource: string, actions: string[]) =>
      checkAllPermissionsUtil(roles, resource, actions),
    [roles]
  );

  return (
    <RBACContext.Provider
      value={{
        roles,
        isLoading,
        hasPermission,
        hasAnyPermission,
        hasAllPermissions,
      }}
    >
      {children}
    </RBACContext.Provider>
  );
};
