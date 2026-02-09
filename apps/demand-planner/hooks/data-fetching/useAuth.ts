import { post } from "@/lib/http-client";
import {
  createAuthHooks,
  useGetSSORedirectUrlWithRouter,
  PostFunction,
} from "@workspace/shared-lib/auth";

// Create the hooks using the shared auth package
// demand-planner uses Horizon URL for auth endpoints
const {
  useLogin: useLoginBase,
  useSSOCallback: useSSOCallbackBase,
  useEncryptToken: useEncryptTokenBase,
} = createAuthHooks(post as PostFunction, { useHorizonUrl: true });

// Export the hooks with the correct types
export const useLogin = useLoginBase;
export const useSSOCallback = useSSOCallbackBase;
export const useEncryptToken = useEncryptTokenBase;
export const useGetSSORedirectUrl = useGetSSORedirectUrlWithRouter;
