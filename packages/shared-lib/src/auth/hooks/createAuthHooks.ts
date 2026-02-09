import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/router";
import { useSearchParams } from "next/navigation";
import {
  LoginData,
  LoginResponse,
  OAuthCallbackData,
  EncryptTokens,
  EncryptTokenResponse,
} from "../types";
import { MainResponse, PostFunction } from "./useAuth";

/**
 * Creates authentication hooks for an app
 * Each app should call this once and export the resulting hooks
 * @param post - The HTTP post function from the app's http-client
 * @param options - Optional configuration for the hooks
 */
export function createAuthHooks(
  post: PostFunction,
  options?: { useHorizonUrl?: boolean }
) {
  const useHorizonUrl = options?.useHorizonUrl ?? false;

  const useLogin = () => {
    return useMutation<MainResponse<LoginResponse>, Error, LoginData>({
      mutationFn: (data) =>
        post("/auth/login", data, useHorizonUrl ? { useHorizonUrl: true } : {}),
    });
  };

  const useSSOCallback = () => {
    return useMutation<MainResponse<LoginResponse>, Error, OAuthCallbackData>({
      mutationFn: (data) =>
        post(
          "/auth/callback",
          data,
          useHorizonUrl ? { useHorizonUrl: true } : {}
        ),
    });
  };

  const useEncryptToken = () => {
    return useMutation<
      MainResponse<EncryptTokenResponse>,
      Error,
      EncryptTokens
    >({
      mutationFn: (data) =>
        post(
          `/auth/encryption`,
          {
            access_token: data?.access_token,
            refresh_token: data?.refresh_token,
          },
          useHorizonUrl ? { useHorizonUrl: true } : {}
        ),
    });
  };

  return {
    useLogin,
    useSSOCallback,
    useEncryptToken,
  };
}

/**
 * Hook for getting SSO redirect URL using Next.js router
 * For apps using pages router (demand-planner)
 */
export function useGetSSORedirectUrlWithRouter() {
  const router = useRouter();

  const getSSOUrl = (provider: string) => {
    const realms = (router.query.realm as string) || "ideaboxai";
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

/**
 * Hook for getting SSO redirect URL using Next.js searchParams
 * For apps using app router (aqua-supply, demand-forecasting)
 */
export function useGetSSORedirectUrlWithSearchParams() {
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
