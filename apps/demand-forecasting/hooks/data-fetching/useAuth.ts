import { post } from "@/lib/http-client";
import { useMutation } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { MainResponse } from "./types";

interface LoginResponse {
  token: string;
  user_details: {
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    tenant_name: string;
    roles?: string[];
  };
}

interface LoginData {
  username: string;
  password: string;
}

interface OAuthCallbackData {
  authCode: string;
  redirectUri: string;
  realm?: string;
}

export const useLogin = () => {
  return useMutation<MainResponse<LoginResponse>, Error, LoginData>({
    mutationFn: (data) => post("/auth/login", data),
  });
};

export const useSSOCallback = () => {
  return useMutation<MainResponse<LoginResponse>, Error, OAuthCallbackData>({
    mutationFn: (data) => post("/auth/callback", data),
  });
};

export function useGetSSORedirectUrl() {
  const searchParams = useSearchParams();

  const getSSOUrl = (provider: string) => {
    const realms = searchParams.get("realm") || "ideaboxai";
    const iamUrl =
      process.env.NEXT_PUBLIC_IAM_URL || "https://iam.ideaboxai.com";
    const baseUrl = `${iamUrl}/realms/${realms}/protocol/openid-connect/auth`;

    const params = new URLSearchParams({
      client_id:
        process.env.NEXT_PUBLIC_CLIENT_ID || "ideaboxai-serverless-apis",
      response_type: "code",
      redirect_uri:
        process.env.NEXT_PUBLIC_SSO_REDIRECT_URI ||
        "http://localhost:3000/auth/sso",
    });

    if (provider === "google") {
      params.append("kc_idp_hint", "google");
      return `${baseUrl}?${params.toString()}`;
    } else if (provider === "microsoft") {
      params.append("kc_idp_hint", "microsoft");
      return `${baseUrl}?${params.toString()}`;
    }

    return "";
  };

  return getSSOUrl;
}

interface EncryptTokens {
  access_token: string;
  refresh_token: string;
}

interface EncryptTokenResponse {
  status: string;
  encrypted_data: string;
}

export const useEncryptToken = () => {
  return useMutation<MainResponse<EncryptTokenResponse>, Error, EncryptTokens>({
    mutationFn: (data) =>
      post(`/auth/encryption`, {
        access_token: data?.access_token,
        refresh_token: data?.refresh_token,
      }),
  });
};
