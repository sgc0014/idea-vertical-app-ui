import { useMutation } from "@tanstack/react-query";
import { NoDataResponse } from "@/hooks/data-fetching/types";
import { post } from "@/lib/http-client";
import { MainResponse } from "@workspace/shared-lib/auth";

interface ForgotPasswordData {
  email: string;
}
interface VerifyCodeData {
  email: string;
  code: string;
}
interface ResetPasswordData {
  username: string;
  new_password: string;
  reset_token: string;
}

export const useForgotPassword = () => {
  return useMutation<NoDataResponse, Error, ForgotPasswordData>({
    mutationFn: (data) => post("/auth/forgot-password", data),
  });
};

export const useVerifyCode = () => {
  return useMutation<
    MainResponse<{ reset_token: string }>,
    Error,
    VerifyCodeData
  >({
    mutationFn: (data) => post("/auth/verify-reset-code", data),
  });
};

export const useResetPassword = () => {
  return useMutation<NoDataResponse, Error, ResetPasswordData>({
    mutationFn: (data) => post("/auth/set-new-password", data),
  });
};
