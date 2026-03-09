import { Role } from "@/hooks/data-fetching/useAccount";

/**
 * Checks if user has a specific permission for a resource
 * @param roles - Array of roles assigned to the user
 * @param resource - Resource name (e.g., "workbench", "demand_source", "data_source", "connection_profile")
 * @param action - Action name (e.g., "view", "create", "update", "delete")
 * @returns true if user has the permission, false otherwise
 */
export const hasPermission = (
  roles: Role[] | undefined,
  resource: string,
  action: string
): boolean => {
  if (!roles || roles.length === 0) {
    return false;
  }

  // Check if any role has the requested permission
  return roles.some((role) => {
    const accessConfig = role.access_config.find(
      (config) => config.name === resource
    );
    return accessConfig?.values.includes(action) ?? false;
  });
};

/**
 * Checks if user has any of the specified permissions for a resource
 * @param roles - Array of roles assigned to the user
 * @param resource - Resource name
 * @param actions - Array of action names to check
 * @returns true if user has at least one of the permissions
 */
export const hasAnyPermission = (
  roles: Role[] | undefined,
  resource: string,
  actions: string[]
): boolean => {
  if (!roles || roles.length === 0 || actions.length === 0) {
    return false;
  }

  return actions.some((action) => hasPermission(roles, resource, action));
};

/**
 * Checks if user has all of the specified permissions for a resource
 * @param roles - Array of roles assigned to the user
 * @param resource - Resource name
 * @param actions - Array of action names to check
 * @returns true if user has all of the permissions
 */
export const hasAllPermissions = (
  roles: Role[] | undefined,
  resource: string,
  actions: string[]
): boolean => {
  if (!roles || roles.length === 0 || actions.length === 0) {
    return false;
  }

  return actions.every((action) => hasPermission(roles, resource, action));
};

/**
 * Gets all permissions for a specific resource across all roles
 * @param roles - Array of roles assigned to the user
 * @param resource - Resource name
 * @returns Array of unique action names the user has for the resource
 */
export const getResourcePermissions = (
  roles: Role[] | undefined,
  resource: string
): string[] => {
  if (!roles || roles.length === 0) {
    return [];
  }

  const permissions = new Set<string>();
  roles.forEach((role) => {
    const accessConfig = role.access_config.find(
      (config) => config.name === resource
    );
    accessConfig?.values.forEach((action) => permissions.add(action));
  });

  return Array.from(permissions);
};
