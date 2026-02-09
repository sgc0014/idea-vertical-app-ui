import React, { useEffect } from "react";
import { useResetPassword } from "@/hooks/data-fetching/useForgotPassword";
import { useRouter } from "next/router";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { H3 } from "@/components/ui/typography";
import { ArrowLeft, Check, X } from "lucide-react";
import Link from "next/link";
import { validate_new_password } from "@/utilities/validate_new_password";
import MainWrapper from "@/components/ui/auth/main-wrapper";
import EyePasswordComponent from "@/components/ui/eyePasswordComponent";
import { Label } from "@/components/ui/label";

export default function ResetPassword() {
  const { mutate: resetPassword, isPending } = useResetPassword();
  const router = useRouter();

  const [newPassword, setNewPassword] = React.useState("");
  const [confirmNewPassword, setConfirmNewPassword] = React.useState("");
  const [error, setError] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [lengthOk, setLengthOk] = React.useState(false);
  const [uppercaseOk, setUppercaseOk] = React.useState(false);
  const [numberOk, setNumberOk] = React.useState(false);

  const passwordMatch = newPassword === confirmNewPassword;
  const isFieldsEmpty = !newPassword.length && !confirmNewPassword.length;
  const isFormValid = lengthOk && uppercaseOk && numberOk && passwordMatch;
  const isDisabled =
    !isFormValid ||
    !newPassword.trim().length ||
    !confirmNewPassword.trim().length ||
    isPending;

  useEffect(() => {
    if (!passwordMatch) {
      setError("Passwords don't match.");
    }

    const passwordValidation = validate_new_password(newPassword);

    setLengthOk(passwordValidation.lengthOk);
    setUppercaseOk(passwordValidation.uppercaseOk);
    setNumberOk(passwordValidation.numberOk);

    if (isFormValid || isFieldsEmpty || !confirmNewPassword.length) {
      setError("");
    }
  }, [
    newPassword,
    passwordMatch,
    isFormValid,
    isFieldsEmpty,
    confirmNewPassword,
  ]);

  const handleFormSubmission = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    setError("");

    const formData = new FormData(event.currentTarget);
    const new_password = formData.get("newPassword") as string;
    const username = router.query.email as string;
    const reset_token = (localStorage.getItem("reset_token") as string) || "";

    resetPassword(
      { username, new_password, reset_token },
      {
        onSuccess: (response) => {
          if (response && response.status_code === 200) {
            router.push({
              pathname: "/auth/password-reset-successful",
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
      <H3 className="text-center">Reset your password</H3>
      <form onSubmit={handleFormSubmission} className="space-y-6">
        <div className="space-y-2 mb-5">
          <div className="space-y-2">
            <Label>New Password</Label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                name="newPassword"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Please enter new password"
                className="bg-transparent"
              />
              <EyePasswordComponent
                showPassword={showPassword}
                clickHandler={() => setShowPassword(!showPassword)}
              />
            </div>
          </div>

          {isFieldsEmpty ? (
            <ul className="text-xs space-y-2 text-gray-700">
              <li>&ndash; Use at least 8 characters</li>
              <li>&ndash; Include at least one uppercase letter</li>
              <li>&ndash; Include at least one number</li>
            </ul>
          ) : (
            <ul className="text-xs space-y-2">
              <li className={lengthOk ? "text-success" : "text-error"}>
                <span className="flex items-center">
                  {lengthOk ? <Check size={12} /> : <X size={12} />}
                  <span className="ml-1">Use at least 8 characters</span>
                </span>
              </li>
              <li className={uppercaseOk ? "text-success" : "text-error"}>
                <span className="flex items-center">
                  {uppercaseOk ? <Check size={12} /> : <X size={12} />}
                  <span className="ml-1">
                    Include at least one uppercase letter
                  </span>
                </span>
              </li>
              <li className={numberOk ? "text-success" : "text-error"}>
                <span className="flex items-center">
                  {numberOk ? <Check size={12} /> : <X size={12} />}
                  <span className="ml-1">Include at least one number</span>
                </span>
              </li>
            </ul>
          )}

          <div className="pt-2 space-y-2">
            <Label>Confirm New Password</Label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                name="confirmNewPassword"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="Please confirm new password"
                className="bg-transparent"
              />
              <EyePasswordComponent
                showPassword={showPassword}
                clickHandler={() => setShowPassword(!showPassword)}
              />
            </div>
          </div>
          {error && <span className="text-error text-xs">{error}</span>}
        </div>

        <div className="flex gap-4">
          <Button type="button" variant="ghost">
            <Link href="/auth/verify-code">Back</Link>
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
