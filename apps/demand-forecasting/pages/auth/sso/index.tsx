import * as React from "react";
import { useSSOCallback } from "@/hooks/data-fetching/useAuth";
import { toast } from "@/hooks/use-toast";
import { setAuthTokens } from "@workspace/shared-lib/auth";
import { useSearchParams } from "next/navigation";
import { useRouter } from "next/router";
import { useEffect } from "react";
import Loader from "../../../components/ui/loader";

export default function SSO() {
  const searchParams = useSearchParams();
  const { mutate: sendCode } = useSSOCallback();
  const router = useRouter();
  useEffect(() => {
    const code = searchParams.get("code")?.trim();
    const issUrl = searchParams.get("iss");
    let realm = "ideaboxai";
    if (issUrl) {
      const realmMatch = issUrl.match(/\/realms\/([^/]+)/);
      if (realmMatch && realmMatch[1]) {
        realm = realmMatch[1];
      }
    }

    if (code) {
      sendCode(
        {
          authCode: code,
          redirectUri:
            process.env.NEXT_PUBLIC_SSO_REDIRECT_URI ||
            "http://localhost:3000/auth/sso",
          realm,
        },
        {
          onSuccess: (response) => {
            setAuthTokens(response.data.token, response.data.refresh_token);

            router.push(`/`).then(() =>
              toast({
                title: "Login successful",
              })
            );
          },
          onError: (error) => {
            // Handle error (already handled in mutation, but can add additional handling)
            console.error("Login error:", error.message);
          },
        }
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, sendCode]);

  return (
    <div className="h-screen w-screen flex items-center justify-center">
      <Loader />
    </div>
  );
}
