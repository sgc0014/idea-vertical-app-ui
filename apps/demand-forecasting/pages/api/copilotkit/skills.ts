import type { NextApiRequest, NextApiResponse } from "next";

const backendUrl =
  process.env.NEXT_PUBLIC_COPILOT_AGENT_URL || "https://clark-construction-ai-backend.onrender.com";

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (req.method !== "GET") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const response = await fetch(`${backendUrl}/copilotagent/skills`);
    if (!response.ok) {
      return res.status(response.status).json({ error: "Failed to fetch skills" });
    }
    const skills = await response.json();
    return res.status(200).json(skills);
  } catch {
    return res.status(502).json({ error: "Backend unavailable" });
  }
}
