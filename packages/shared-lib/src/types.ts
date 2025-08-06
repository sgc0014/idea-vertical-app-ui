export interface ToolManifest {
  tool_manifest?: {
    tool_id?: string;
    auth_config?: {
      scopes?: string[];
      authorization_generation_url?: string;
      redirect_uri?: string;
    };
  };
} 