import { get } from "@/lib/http-client";
import { useQuery } from "@tanstack/react-query";
import { MainResponse } from "./types";
import { useAccountDetails } from "./useAccount";

export interface AccessConfig {
  name: string;
  values: string[];
}

export interface RoleUser {
  id: string;
  name: string;
  profile_image_url: string | null;
}

export interface Role {
  id: string;
  name: string;
  description: string;
  access_config: AccessConfig[];
  policies: unknown[];
  groups: unknown[];
  users: RoleUser[];
  created_by: string;
  created_at: string;
  last_modified_at: string;
}

export interface RolesResponse {
  data: Role[];
  page: number;
  page_size: number;
  total_count: number;
}

// Get user roles based on account details
export const useUserRoles = () => {
  const { data: accountData } = useAccountDetails();
  const userId = accountData?.data?.id;

  return useQuery<MainResponse<RolesResponse>, Error>({
    queryKey: ["user-roles", userId],
    queryFn: async () => {
      if (!userId) {
        throw new Error("User ID is required");
      }

      return await get<MainResponse<RolesResponse>>("/roles/fetch", {
        params: {
          users: [userId],
        },
        useHorizonUrl: true,
      });
    },
    enabled: !!userId,
  });
};
