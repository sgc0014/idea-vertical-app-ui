import { useMutation, useQuery } from "@tanstack/react-query";
import { get, post } from "@/lib/http-client";

interface AccountData {
  id: string;
  email: string;
  full_name: string;
  profile_image_url: string | null;
  roles?: string[];
  username?: string;

  // Add other account fields as needed
}

interface AccountResponse {
  data: AccountData;
  success: boolean;
  message?: string;
}

export interface SupportRequestAttachmentPayload {
  name: string;
  type: string;
  size: number;
  dataUrl: string;
}

export interface SupportRequestPayload {
  applicationName: string;
  username: string;
  requestedDate: string;
  issueSummary: string;
  issueDescription: string;
  subject: string;
  body: string;
  attachments: SupportRequestAttachmentPayload[];
  mode: "development" | "production";
}

interface MainResponse<Data> {
  message: string;
  status_code?: number;
  status?: number;
  code?: number;
  data?: Data;
}

export function useAccountDetails() {
  return useQuery<AccountResponse>({
    queryKey: ["account", "details"],
    queryFn: async () => {
      try {
        return await get<AccountResponse>("/account/details");
      } catch (error) {
        // For now, return mock data when API is not available
        console.warn("Account API not available, using mock data", error);
        return {
          data: {
            id: "1",
            email: "user@example.com",
            full_name: "Demo User",
            profile_image_url: null,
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

export function useSubmitSupportRequest() {
  return useMutation<MainResponse<unknown>, Error, SupportRequestPayload>({
    mutationFn: async (payload) => {
      return await post("/users/support-request", payload);
    },
  });
}
