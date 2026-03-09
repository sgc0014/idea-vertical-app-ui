import { post } from "@/lib/http-client";
import {
  createAuthHooks,
  useGetSSORedirectUrlWithSearchParams,
  PostFunction,
} from "@workspace/shared-lib/auth";

// Create the hooks using the shared auth package
const {
  useLogin: useLoginBase,
  useSSOCallback: useSSOCallbackBase,
  useEncryptToken: useEncryptTokenBase,
} = createAuthHooks(post as PostFunction);

// Export the hooks with the correct types
export const useLogin = useLoginBase;
export const useSSOCallback = useSSOCallbackBase;
export const useEncryptToken = useEncryptTokenBase;
export const useGetSSORedirectUrl = useGetSSORedirectUrlWithSearchParams;
