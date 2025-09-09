import React, {
  createContext,
  useContext,
  useState,
  ReactNode,
  useEffect,
} from "react";
import { useAccountDetails } from "@/hooks/data-fetching/useAccount";

interface AuthContextType {
  login: (data: {
    fields: string[];
    authSuccess: (data: { token: string; scope: "fill" | "remove" }) => void;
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
  const { data: accountData } = useAccountDetails();

  // Set isAdmin on mount/refresh using account details
  useEffect(() => {
    // TODO: Implement role checking logic based on your backend structure
    if (accountData?.data) {
      // Example: setIsAdmin(accountData.data.roles?.includes('admin'));
      setIsAdmin(false); // Default to false for now
    }
  }, [accountData]);

  const login = async ({
    fields,
    authSuccess,
  }: {
    fields: string[];
    authSuccess: ({
      scope,
      token,
    }: {
      token: string;
      scope: "fill" | "remove";
    }) => void;
  }) => {
    setIsLoading(true);
    try {
      // TODO: Implement your authentication logic here
      console.log("Login called with fields:", fields);
      // For now, just call authSuccess with dummy data
      authSuccess({ token: "dummy-token", scope: "fill" });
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
