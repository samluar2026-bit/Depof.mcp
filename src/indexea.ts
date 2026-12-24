import { config } from "./config.js";
import { getSpace } from "./depof.js";

type IndexeaAction = "request" | "status";

export async function indexea(spaceId: string, action: IndexeaAction, userName?: string) {
  // Respect the MCP server's explicit space allowlist before contacting Depof.
  await getSpace(spaceId);

  const space = await getSpace(spaceId);
  const requesterName = userName?.trim() || space.owner_name;
  if (!requesterName) throw new Error("No se pudo identificar al usuario de Depof. Indica user_name en la herramienta.");

  const response = await fetch(config.indexeaApiUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      action,
      space_id: spaceId,
      user_name: requesterName,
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
