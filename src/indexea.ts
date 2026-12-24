import { config } from "./config.js";
import { getSpace } from "./depof.js";

type IndexeaAction = "request" | "status";

export async function indexea(spaceId: string, action: IndexeaAction) {
  // Respect the MCP server's explicit space allowlist before contacting Depof.
  await getSpace(spaceId);

  if (!config.indexeaUserName) {
    throw new Error("Indexea MCP is not configured: set DEPOF_INDEXEA_USER_NAME on the server.");
  }

  const response = await fetch(config.indexeaApiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action,
      space_id: spaceId,
      user_name: config.indexeaUserName,
    }),
    signal: AbortSignal.timeout(15_000),
  });

  const payload = await response.json().catch(() => ({})) as {
    error?: string;
    published?: boolean;
    url?: string | null;
    request?: unknown;
    already?: boolean;
  };

  if (!response.ok) {
    throw new Error(payload.error || `Depof Indexea returned HTTP ${response.status}.`);
  }

  return payload;
}
