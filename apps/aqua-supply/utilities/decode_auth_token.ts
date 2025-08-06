import { jwtDecode } from "jwt-decode";
import { getAuthToken } from "@/lib/http-client";

interface UserDetails {
  name: string;
  email: string;
  tenant: string;
}

export function decode_auth_token(): UserDetails | null {
  const token = getAuthToken();
  if (!token) return null;

  try {
    const decoded = jwtDecode(token) as UserDetails;
    return {
      name: decoded.name || "User",
      email: decoded.email || "user@example.com",
      tenant: decoded.tenant || "ideaboxai",
    };
  } catch (error) {
    console.error("Error decoding JWT token:", error);
    return null;
  }
}