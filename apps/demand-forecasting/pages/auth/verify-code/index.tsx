import React, { useCallback, useEffect, useMemo } from "react";
import { cn } from "@/lib/utils";
import MainWrapper from "@/components/ui/auth/main-wrapper";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { H3, Small } from "@/components/ui/typography";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import {
  useForgotPassword,
  useVerifyCode,
} from "@/hooks/data-fetching/useForgotPassword";
import { useRouter } from "next/router";
import { Label } from "@/components/ui/label";
// Memoized timer display component to prevent unnecessary re-renders
const TimerDisplay = React.memo(({ timer }: { timer: number }) => {
  return <>{timer > 0 ? `(${timer}s)` : ""}</>;
});
TimerDisplay.displayName = "TimerDisplay";

export default function VerifyCode() {
  const { mutate: verifyCode, isPending } = useVerifyCode();
  const { mutate: forgotPassword } = useForgotPassword();
  const [error, setError] = React.useState("");
  const router = useRouter();
  const [code, setCode] = React.useState("");
  const [timer, setTimer] = React.useState(0); //cooldown for Send again button (30s)

  const isDisabled = useMemo(
    () => !!error || !code.trim().length || isPending,
    [error, code, isPending]
  );

  const email = router.query.email as string;

  // On mount, check localStorage for a saved verifyCodeDeadline
  useEffect(() => {
    const storedDeadline = localStorage.getItem("verifyCodeDeadline");

    if (storedDeadline) {
      const deadline = parseInt(storedDeadline, 10);
      const now = Date.now();

      if (deadline > now) {
        const remaining = Math.floor((deadline - now) / 1000);
        setTimer(remaining);
      } else {
        localStorage.removeItem("verifyCodeDeadline");
      }
    }
  }, []);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;

    if (timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => {
          const next = prev - 1;

          if (next <= 0) {
            localStorage.removeItem("verifyCodeDeadline");
            return 0;
          }
          return next;
        });
      }, 1000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [timer]);

  const handleFormSubmission = useCallback(
    (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setError("");

      const formData = new FormData(event.currentTarget);
      const code = formData.get("code") as string;

      verifyCode(
        { email, code },
        {
          onSuccess: (response) => {
            if (response.status_code === 200) {
              localStorage.removeItem("verifyCodeDeadline");
              localStorage.setItem(
                "reset_token",
                response.data.reset_token as string
              );
              router.push({
                pathname: "/auth/reset-password",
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
    },
    [email, verifyCode, router]
  );

  const sendCodeAgain = useCallback(() => {
    setError("");
    setCode("");

    const newDeadline = Date.now() + 30000; // 30 seconds
    localStorage.setItem("verifyCodeDeadline", String(newDeadline));
    setTimer(30);

    forgotPassword(
      { email },
      {
        onError: (error) => {
          setError(error.message);
        },
      }
    );
  }, [email, forgotPassword]);

  return (
    <MainWrapper>
      <div className="text-center space-y-2">
        <H3>Check Your Email</H3>
        <Small className="text-gray-700">
          We&apos;ve sent a verification code to your email. Enter the code
          below to reset your password.
        </Small>
      </div>

      <form onSubmit={handleFormSubmission} className="space-y-6">
        <div className="space-y-2">
          <Label>Code</Label>
          <Input
            type="number"
            name="code"
            onChange={(e) => setCode(e.target.value)}
            value={code}
            onFocus={() => setError("")}
            placeholder="Please enter the code"
            className={cn("bg-transparent no-spinner", error && "border-error")}
          />
          {error ? (
            <div className="flex gap-2 text-sm text-right ml-auto w-fit items-center">
              <span className="text-error text-xs">{error}</span>
              <Button
                onClick={sendCodeAgain}
                type="button"
                variant="link"
                disabled={timer > 0}
                className="p-0 h-fit text-gray-700 underline"
              >
                Send again
                <TimerDisplay timer={timer} />
              </Button>
            </div>
          ) : (
            <div className="flex gap-2 text-sm text-right text-gray-500 ml-auto w-fit items-center">
              <span>Didn&apos;t receive it?</span>
              <Button
                type="button"
                variant="link"
                onClick={sendCodeAgain}
                disabled={timer > 0}
                className="p-0 h-fit text-gray-700 underline"
              >
                Send again
                <TimerDisplay timer={timer} />
              </Button>
            </div>
          )}
        </div>
        <div className="flex gap-4">
          <Button type="button" variant="ghost">
            <Link href="/auth/forgot-password" className="text-sm w-full">
              Back
            </Link>
          </Button>
          <Button
            type="submit"
            className="w-full"
            isLoading={isPending}
            disabled={isDisabled}
          >
            Continue
          </Button>
        </div>

        <Button variant="ghost" className="w-full">
          <ArrowLeft className="h-4 w-4" />
          <Link href="/auth/login">Back to Sign In</Link>
        </Button>
      </form>
    </MainWrapper>
  );
}
