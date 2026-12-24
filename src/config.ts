import "dotenv/config";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

const allowedIds = (process.env.DEPOF_ALLOWED_SPACE_IDS ?? "")
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

for (const id of allowedIds) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) {
    throw new Error("DEPOF_ALLOWED_SPACE_IDS contains an invalid UUID.");
  }
}

export const config = {
  host: process.env.HOST?.trim() || "0.0.0.0",
  port: Number(process.env.PORT || 3000),
  bearerToken: required("MCP_BEARER_TOKEN"),
  supabaseUrl: required("SUPABASE_URL"),
  serviceRoleKey: required("SUPABASE_SERVICE_ROLE_KEY"),
  allowedSpaceIds: new Set(allowedIds),
  indexeaUserName: process.env.DEPOF_INDEXEA_USER_NAME?.trim() || "",
  indexeaApiUrl: process.env.DEPOF_INDEXEA_API_URL?.trim() || "https://depof.lovable.app/api/public/indexea",
};

if (!Number.isInteger(config.port) || config.port < 1 || config.port > 65535) {
  throw new Error("PORT must be a valid TCP port.");
}
if (config.bearerToken.length < 32) {
  throw new Error("MCP_BEARER_TOKEN must contain at least 32 characters.");
}