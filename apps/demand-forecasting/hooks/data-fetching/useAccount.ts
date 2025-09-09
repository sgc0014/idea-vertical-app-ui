import { useQuery } from "@tanstack/react-query";
import { httpClient } from "@/lib/http-client";

interface AccountData {
  id: string;
  email: string;
  name: string;
  roles?: string[];
  // Add other account fields as needed
}

interface AccountResponse {
  data: AccountData;
  success: boolean;
  message?: string;
}

export function useAccountDetails() {
  return useQuery<AccountResponse>({
    queryKey: ["account", "details"],
    queryFn: async () => {
      try {
        return await httpClient.get<AccountResponse>("/account/details");
      } catch (error) {
        // For now, return mock data when API is not available
        console.warn("Account API not available, using mock data");
        return {
          data: {
            id: "1",
            email: "user@example.com",
            name: "Demo User",
            roles: ["user"],
          },
          success: true,
        };
      }
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 1,
  });
}
