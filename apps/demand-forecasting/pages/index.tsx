import * as React from "react";
import { getAuthToken, getRefreshToken } from "@workspace/shared-lib/auth";
import { redirectWithQueryParam } from "@/lib/routing-utils";
import { useRouter } from "next/router";
import { useEffect } from "react";
import Loader from "../components/ui/loader";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const token = getAuthToken();
    const refreshToken = getRefreshToken();

    // Redirect to login if we have neither access token nor refresh token
    const redirectPath = token || refreshToken ? "/dashboard" : "/auth/login";
    const redirectUrl = redirectWithQueryParam(router.query, redirectPath);
    router.push(redirectUrl);
  }, [router]);

  return (
    <div className="h-screen w-screen flex items-center justify-center">
      <Loader />
    </div>
  );
}
