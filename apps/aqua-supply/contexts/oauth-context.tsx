import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { loginPopUp } from '../lib/oauth-service';
import { ToolManifest } from '@/hooks/data-fetching/useAgentMeta';
import { useEncryptToken } from '@/hooks/data-fetching/useAuth';
import { useAccountDetails } from '@/hooks/data-fetching/useAccount';
import { ROLES } from '@/utilities/constants';

interface AuthContextType {
  login: (data: {
    toolManifest: ToolManifest | undefined;
    fields: string[];
    authSuccess: (data: { token: string; scope: 'fill' | 'remove' }) => void;
  }) => void;
  isLoading: boolean;
  isAdmin: boolean;
  setIsAdmin: (isAdmin: boolean) => void;
}

const AuthContext = createContext<AuthContextType>({
  login: () => {},
  isLoading: false,
  isAdmin: false,
  setIsAdmin: () => {},
});

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const { mutateAsync: encryptTokenMutation } = useEncryptToken();
  const { data: accountData } = useAccountDetails();

  // Set isAdmin on mount/refresh using account details
  useEffect(() => {
    let roles: string[] | undefined = undefined;
    if (Array.isArray(accountData?.data?.roles)) {
      roles = accountData.data.roles;
    } else if (Array.isArray((accountData?.data as any)?.user_details?.roles)) {
      roles = (accountData?.data as any).user_details.roles;
    }
    if (Array.isArray(roles)) {
      setIsAdmin(roles.includes(ROLES.SYSTEM_ADMIN));
    } else {
      setIsAdmin(false);
    }
  }, [accountData]);

  const generateTokens = async ({
    code,
    pkc,
    toolManifest,
    fields,
  }: {
    code: string;
    pkc: string;
    fields: string[];
    toolManifest?: ToolManifest;
  }) => {
    // first field is client and second tenent (as order from BE)
    const [clientId, tenantId] = fields;

    const cfg = toolManifest?.tool_manifest;
    const url = cfg?.auth_config?.token_generation_url?.replace('{TENANT_ID}', tenantId) ?? '';

    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: cfg?.auth_config.grant_type ?? '',
        client_id: clientId,
        code,
        redirect_uri: process.env.NEXT_PUBLIC_FRONTEND_BASE_URL + '/auth-callback.html',
        code_verifier: pkc,
      }),
    });
    const { access_token, refresh_token } = await resp.json();
    return { access_token, refresh_token };
  };

  const encryptToken = async (data: { access_token: string; refresh_token: string }) => {
    try {
      const response = await encryptTokenMutation(data);
      return response;
    } catch (error) {
      console.log({ error });
    }
  };

  const login = async ({
    fields,
    toolManifest,
    authSuccess,
  }: {
    toolManifest: ToolManifest | undefined;
    fields: string[];
    authSuccess: ({ scope, token }: { token: string; scope: 'fill' | 'remove' }) => void;
  }) => {
    setIsLoading(true);
    try {
      const res = await loginPopUp({ toolManifest, fields });
      const tokens = await generateTokens({
        code: res.code,
        pkc: res.pkceVerifier,
        toolManifest,
        fields,
      });

      const encryptedResponse = await encryptToken({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
      });
      // Set isAdmin from login response if available
      // (Assume login response is available in encryptedResponse or via a callback)
      // If you have direct access to roles in the login response, set isAdmin here as well
      authSuccess({ token: encryptedResponse?.data?.encrypted_data ?? '', scope: 'fill' });
    } catch (error) {
      console.log({ error });
    }

    setIsLoading(false);
  };

  return (
    <AuthContext.Provider value={{ login, isLoading, isAdmin, setIsAdmin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  return useContext(AuthContext);
};
