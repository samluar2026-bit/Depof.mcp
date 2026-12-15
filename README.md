# Depof.mcp

Independent Model Context Protocol (MCP) server for connecting compatible AI clients to selected Depof spaces.

This repository is separate from the Depof application and does not modify `depof-ai`.

## Current capabilities

The server exposes these MCP tools:

- `list_spaces` - list explicitly allowlisted spaces.
- `get_space` - read space metadata.
- `list_files` - list file paths.
- `read_file` - read a file.
- `edit_file` - update an existing file through Depof's `save_file_version` RPC.
- `create_file` - create a new file.
- `delete_file` - delete a file only when the caller repeats its exact path in `confirm_path`.

## Security model

This first version is a **single-owner, allowlist-based server**, not a multi-user OAuth service.

- Every MCP HTTP request must include `Authorization: Bearer <MCP_BEARER_TOKEN>`.
- The token must be a high-entropy secret of at least 32 characters.
- The server uses the Supabase service-role key only on the server.
- The server can access only UUIDs listed in `DEPOF_ALLOWED_SPACE_IDS`.
- An empty allowlist disables all space access.
- File paths are checked against absolute paths and traversal segments.
- File content is limited to 1 MB.
- Delete operations require an exact path confirmation.

**Important:** The existing Depof schema uses `owner_name` and permissive RLS policies. This MCP server therefore does not treat a Depof display name or a supplied space ID as proof of ownership. The operator must explicitly configure the allowed space UUIDs and protect the server token. Do not deploy this server with an unrestricted allowlist or expose the service-role key to clients. A future multi-user release should add real Supabase Auth identity binding and per-user OAuth grants.

## Requirements

- Node.js 20 or newer
- A Supabase project used by Depof
- The Supabase service-role key, stored only in the server environment

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Copy `.env.example` to `.env`.
3. Set `MCP_BEARER_TOKEN` to a random secret of at least 32 characters.
4. Set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
5. Replace the example UUID in `DEPOF_ALLOWED_SPACE_IDS` with only the space IDs you explicitly authorize. Use an empty value to disable all access.
6. Start the server:

   ```bash
   npm run dev
   ```

For production:

```bash
npm run build
npm start
```

The MCP endpoint is `/mcp`; the health endpoint is `/health`.

## Client connection

Configure a compatible MCP client with the server's HTTPS endpoint and the bearer token as an HTTP Authorization header. Do not paste the service-role key into an AI client. The host must support remote MCP over Streamable HTTP and custom authorization headers.

## Deployment status

This repository contains the server source only. No hosting service has been configured and no server has been deployed.
