import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { H3, Small } from "@/components/ui/typography";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import React from "react";
import { useForgotPassword } from "@/hooks/data-fetching/useForgotPassword";
import { useRouter } from "next/router";
import { cn } from "@/lib/utils";
import MainWrapper from "@/components/ui/auth/main-wrapper";
import { Label } from "@/components/ui/label";

export default function ForgotPassword() {
  const { mutate: forgotPassword, isPending } = useForgotPassword();
  const router = useRouter();
  const [error, setError] = React.useState("");
  const [email, setEmail] = React.useState("");

  const isDisabled = !!error || !email.trim().length || isPending;

  const handleFormSubmission = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");

    const formData = new FormData(event.currentTarget);
    const email = formData.get("email") as string;

    forgotPassword(
      { email },
      {
        onSuccess: (response) => {
          if (response && response.status_code === 200) {
            localStorage.removeItem("reset_token");
            router.push({
              pathname: "/auth/verify-code",
              query: { email },
            });
          } else {
            setError(response.message);
          }
        },
        onError: (error) => {
          setError(error.message);
        },
      }
    );
  };

  return (
    <MainWrapper>
      <div className="text-center space-y-2">
        <H3>Forgot your password?</H3>
        <Small className="text-gray-700">
          Enter your email address, and we&apos;ll help you in resetting your
          password
        </Small>
      </div>

      <form onSubmit={handleFormSubmission} className="space-y-6">
        <div className="space-y-2">
          <Label>Email</Label>
          <Input
            type="email"
            name="email"
            onFocus={() => setError("")}
            onChange={(e) => setEmail(e.target.value)}
            className={cn("bg-transparent", error && "border-error")}
            placeholder="Please enter your email"
          />
          {error && <span className="text-error text-xs">{error}</span>}
        </div>
        <Button
          variant="default"
          type="submit"
          className="w-full"
          isLoading={isPending}
          disabled={isDisabled}
        >
          Continue
        </Button>
        <Link
          type="button"
          href={"/auth/login"}
          className="flex items-center justify-center gap-2 text-text"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sign In
        </Link>
      </form>
    </MainWrapper>
  );
}
