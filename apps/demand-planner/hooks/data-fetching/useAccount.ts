import { del, get, post, postForm, put } from "@/lib/http-client";
import queryClient from "@/lib/query-client";
import { useMutation, useQuery } from "@tanstack/react-query";
import { MainResponse } from "./types";
import {
  getRefreshToken,
  getRefreshPromise,
  getAuthToken,
} from "@workspace/shared-lib/auth";
import { useEffect, useState } from "react";

export interface AccessConfig {
  name: string;
  values: string[];
}

export interface Role {
  id: string;
  name: string;
  access_config: AccessConfig[];
}

export interface AccountDetails {
  id: string;
  email: string;
  full_name: string;
  profile_image_url: string | null;
  username?: string;
  roles?: string[];
  access_configs?: Role[];
  tenant_id?: string;
}

export interface ChangePasswordData {
  current_password: string;
  new_password: string;
}

export interface UpdateProfileData {
  first_name: string;
  last_name: string;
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

// Get account details
export const useAccountDetails = () => {
  const [isRefreshComplete, setIsRefreshComplete] = useState(false);

  useEffect(() => {
    // Wait for refresh token API to complete if there's a refresh token
    const checkRefreshStatus = async () => {
      const refreshToken = getRefreshToken();
      if (!refreshToken) {
        // No refresh token, proceed immediately
        setIsRefreshComplete(true);
        return;
      }

      // Check if there's an ongoing refresh promise
      const refreshPromise = getRefreshPromise();
      if (refreshPromise) {
        try {
          await refreshPromise;
        } catch {
          // Refresh failed, but we'll proceed anyway (http-client will handle retry)
        }
      }

      // Wait a bit for ensureValidToken to potentially start if it hasn't yet
      // This handles the race condition where useAccountDetails is called
      // before ensureValidToken starts
      const accessToken = getAuthToken();
      if (!accessToken) {
        // No access token but we have refresh token - wait a bit for refresh to start
        await new Promise((resolve) => setTimeout(resolve, 100));

        // Check again for refresh promise
        const newRefreshPromise = getRefreshPromise();
        if (newRefreshPromise) {
          try {
            await newRefreshPromise;
          } catch {
            // Refresh failed, proceed anyway
          }
        }
      }

      setIsRefreshComplete(true);
    };

    checkRefreshStatus();
  }, []);

  return useQuery<MainResponse<AccountDetails>, Error>({
    queryKey: ["account"],
    enabled: isRefreshComplete,
    queryFn: async () => {
      return await get("/users/me/", {
        useHorizonUrl: true,
      });
    },
  });
};

// Upload profile image
export const useUploadProfileImage = (userId: string) => {
  return useMutation<
    MainResponse<{ profile_image_url: string }>,
    Error,
    FormData
  >({
    mutationFn: async (formData) => {
      return await postForm(`/users/${userId}/upload/`, formData, {
        isMultiPartForm: true,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account"] });
    },
  });
};

// Delete profile image
export const useDeleteProfileImage = (userId: string) => {
  return useMutation<MainResponse<void>, Error>({
    mutationFn: async () => {
      return await del(`/users/${userId}/image/remove`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account"] });
    },
  });
};

// Change password
export const useChangePassword = (userId: string) => {
  return useMutation<MainResponse<void>, Error, { password: string }>({
    mutationFn: async (data) => {
      return await post(`/users/reset_password`, {
        user_id: userId,
        password: data.password,
      });
    },
  });
};

// Delete account
export const useDeleteAccount = (userId: string) => {
  return useMutation<MainResponse<void>, Error>({
    mutationFn: async () => {
      return await del(`/users/${userId}/delete`);
    },
    onSuccess: () => {
      queryClient.clear();
    },
  });
};

// Update profile
export const useUpdateProfile = (userId: string) => {
  return useMutation<MainResponse<AccountDetails>, Error, UpdateProfileData>({
    mutationFn: async (data) => {
      return await put(`/users/${userId}/update`, data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["account"] });
    },
  });
};

export const useSubmitSupportRequest = () => {
  return useMutation<MainResponse<unknown>, Error, SupportRequestPayload>({
    mutationFn: async (payload) => {
      return await post("/users/support-request", payload);
    },
  });
};
