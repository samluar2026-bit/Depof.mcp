import express from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { config } from "./config.js";
import { createFile, deleteFile, editFile, getSpace, listFiles, listSpaces, readFile } from "./depof.js";
import { requireBearerToken } from "./security.js";
import { indexea } from "./indexea.js";

const server = new McpServer({
  name: "depof-mcp",
  version: "0.1.0",
});

function result(value: unknown) {
  return { content: [{ type: "text" as const, text: JSON.stringify(value, null, 2) }] };
}

server.registerTool("indexea_una_web", {
  description: "Solicita la indexación de la web publicada de un espacio autorizado o consulta el estado de su solicitud. Solo funciona para el usuario configurado en el servidor y espacios incluidos en la lista autorizada; el servidor de Depof valida que sea propietario o colaborador aprobado.",
  inputSchema: {
    space_id: z.string().uuid(),
    action: z.enum(["request", "status"]).default("request"),
    user_name: z.string().min(1).max(120).optional(),
  },
}, async ({ space_id, action, user_name }) => result(await indexea(space_id, action, user_name)));

server.registerTool("list_spaces", {
  description: "List only the Depof spaces explicitly allowed for this MCP server token.",
  inputSchema: {},
}, async () => result(await listSpaces()));

server.registerTool("get_space", {
  description: "Get metadata for one authorized Depof space.",
  inputSchema: { space_id: z.string().uuid() },
}, async ({ space_id }) => result(await getSpace(space_id)));

server.registerTool("list_files", {
  description: "List file paths in an authorized Depof space without returning file contents.",
  inputSchema: { space_id: z.string().uuid() },
}, async ({ space_id }) => result(await listFiles(space_id)));

server.registerTool("read_file", {
  description: "Read a file from an authorized Depof space.",
  inputSchema: { space_id: z.string().uuid(), path: z.string().min(1).max(500) },
}, async ({ space_id, path }) => result(await readFile(space_id, path)));

server.registerTool("edit_file", {
  description: "Replace the contents of an existing file in an authorized Depof space. Uses Depof file-version history.",
  inputSchema: {
    space_id: z.string().uuid(),
    path: z.string().min(1).max(500),
    content: z.string().max(1_000_000),
  },
}, async ({ space_id, path, content }) => result(await editFile(space_id, path, content)));

server.registerTool("create_file", {
  description: "Create a new file in an authorized Depof space. Existing paths are not overwritten.",
  inputSchema: {
    space_id: z.string().uuid(),
    path: z.string().min(1).max(500),
    content: z.string().max(1_000_000),
  },
}, async ({ space_id, path, content }) => result(await createFile(space_id, path, content)));

server.registerTool("delete_file", {
  description: "Delete one file. This destructive action requires confirm_path to exactly match path.",
  inputSchema: {
    space_id: z.string().uuid(),
    path: z.string().min(1).max(500),
    confirm_path: z.string().min(1).max(500),
  },
}, async ({ space_id, path, confirm_path }) => result(await deleteFile(space_id, path, confirm_path)));

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "2mb" }));

app.get("/health", (_req, res) => res.json({ ok: true, service: "depof-mcp" }));

const transport = new StreamableHTTPServerTransport({
  sessionIdGenerator: undefined,
});

app.all("/mcp", requireBearerToken, async (req, res) => {
  try {
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP request failed:", error);
    if (!res.headersSent) res.status(500).json({ error: "MCP request failed." });
  }
});

async function main() {
  await server.connect(transport);
  app.listen(config.port, config.host, () => {
    console.log(`Depof MCP listening on http://${config.host}:${config.port}/mcp`);
  });
}

main().catch((error) => {
  console.error("Failed to start Depof MCP:", error);
  process.exit(1);
});