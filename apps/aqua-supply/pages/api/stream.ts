import type { NextApiRequest, NextApiResponse } from "next";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse
) {
  // Set headers for streaming
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "no-cache, no-transform");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("Transfer-Encoding", "chunked");

  if (req.method === "GET") {
    // Send initial response
    res.write("👋 starting stream...\n");
    await wait(300);

    // Send chunks
    for (let i = 1; i <= 5; i++) {
      res.write(`chunk ${i}\n`);
      await wait(400);
    }

    res.write("✅ done.\n");
    res.end();
  } else if (req.method === "POST") {
    const body = req.body || "";
    const lines = typeof body === "string" ? body.split(/\r?\n/) : [];

    for (const [i, line] of lines.entries()) {
      res.write(`echo ${i + 1}: ${line}\n`);
      await wait(250);
    }

    res.end();
  } else {
    res.status(405).json({ error: "Method not allowed" });
  }
}
