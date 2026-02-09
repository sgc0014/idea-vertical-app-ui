import {
  LoginData,
  LoginResponse,
  OAuthCallbackData,
  EncryptTokens,
  EncryptTokenResponse,
} from "../types";

// MainResponse type - matches the pattern used across apps
export interface MainResponse<Data> {
  message: string;
  status_code?: number;
  status?: number;
  code: number;
  data: Data;
  pagination?: {
    totalCount: number;
    page: number;
    pageSize: number;
    totalPages: number;
  };
}

// Type for the post function that will be passed in
export type PostFunction = <T>(
  endpoint: string,
  data?: any,
  options?: { useHorizonUrl?: boolean },
) => Promise<T>;
