// Placeholder for ToolManifest type used in oauth-service
export interface ToolManifest {
  tool_manifest?: {
    tool_id?: string;
    auth_config?: {
      authorization_generation_url?: string;
      token_generation_url?: string;
      redirect_uri?: string;
      grant_type?: string;
      scopes?: string[];
    };
  };
}

