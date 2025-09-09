import React from "react";
import { H3, Small } from "@/components/ui/typography";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import MainWrapper from "@/components/ui/auth/main-wrapper";

export default function PasswordResetSuccessful() {
  return (
    <MainWrapper>
      <div className="text-center space-y-8">
        <H3>Password Reset Successful!</H3>
        <Small className="text-gray-700">
          Your password has been updated. You can
          <br />
          Sign in with your new password.
        </Small>
      </div>
      <Button className="w-full" variant="gradient">
        <Link className="w-full h-full" href="/auth/login">
          Sign In
        </Link>
      </Button>
    </MainWrapper>
  );
}
