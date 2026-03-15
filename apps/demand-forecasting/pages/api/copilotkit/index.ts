import { NextApiRequest, NextApiResponse } from "next";
import {
  CopilotRuntime,
  ExperimentalEmptyAdapter,
  copilotRuntimeNextJSPagesRouterEndpoint,
} from "@copilotkit/runtime";
import { LangGraphHttpAgent } from "@copilotkit/runtime/langgraph";

const backendUrl =
  process.env.NEXT_PUBLIC_COPILOT_AGENT_URL || "https://clark-construction-ai-backend.onrender.com";

const serviceAdapter = new ExperimentalEmptyAdapter();

export const config = {
  api: {
    responseLimit: false,
  },
  maxDuration: 300,
};

export default async function copilotHandler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Extract auth token from request headers (sent by CopilotKit headers prop)
  // or fall back to the auth_token cookie
  const cubeToken =
    (req.headers["x-cube-token"] as string) || req.cookies?.auth_token || "";

  // Create per-request runtime so each request forwards the user's auth token
  // to the LangGraph backend (LangGraphHttpAgent supports headers natively)
  const runtime = new CopilotRuntime({
    agents: {
      copilot_agent: new LangGraphHttpAgent({
        url: `${backendUrl}/copilotagent`,
        agentId: "copilot_agent",
        headers: cubeToken ? { "x-cube-token": cubeToken } : undefined,
      } as any),
    },
  });

  const handler = copilotRuntimeNextJSPagesRouterEndpoint({
    runtime,
    serviceAdapter,
    endpoint: "/api/copilotkit",
  });

  // Disable response timeout for SSE streaming
  res.socket?.setTimeout(0);
  res.socket?.setNoDelay(true);
  res.socket?.setKeepAlive(true);

  return handler(req, res);
}
