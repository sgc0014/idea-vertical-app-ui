export interface LoginResponse {
  token: string;
  refresh_token: string;
  user_details: {
    username: string;
    email: string;
    first_name: string;
    last_name: string;
    tenant_name: string;
    roles?: string[];
  };
}

export interface RefreshTokenResponse {
  token: string;
  refresh_token: string;
}

export interface LoginData {
  username: string;
  password: string;
  additional_config?: Record<string, any>;
  fingerprint_hash?: string;
}

export interface OAuthCallbackData {
  authCode: string;
  redirectUri: string;
  realm?: string;
}

export interface EncryptTokens {
  access_token: string;
  refresh_token: string;
}

export interface EncryptTokenResponse {
  status: string;
  encrypted_data: string;
}

export interface OAuthResult {
  code: string;
  state: string;
  pkceVerifier: string;
}

export interface UserDetails {
  name: string;
  email: string;
  tenant: string;
  profile_image_url?: string;
}

export interface ToolManifest {
  tool_id?: string;
  tool_manifest?: {
    tool_id?: string;
    auth_config?: {
      token_generation_url?: string;
      grant_type?: string;
      authorization_generation_url?: string;
      redirect_uri?: string;
      scopes?: string[];
    };
  };
}
