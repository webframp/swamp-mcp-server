import { McpServer } from "npm:@modelcontextprotocol/sdk@1.29.0/server/mcp.js";
import { StdioServerTransport } from "npm:@modelcontextprotocol/sdk@1.29.0/server/stdio.js";
import { z } from "npm:zod@3.25.28";

const server = new McpServer({
  name: "swamp",
  version: "0.1.0",
});

export async function swamp(args: string[]): Promise<unknown> {
  const repoDir = Deno.env.get("SWAMP_REPO_DIR");
  const cmd = new Deno.Command("swamp", {
    args: [...args, "--json"],
    stdout: "piped",
    stderr: "piped",
    cwd: repoDir || undefined,
  });
  const { code, stdout, stderr } = await cmd.output();
  const out = new TextDecoder().decode(stdout);
  const err = new TextDecoder().decode(stderr);
  if (code !== 0) {
    throw new Error(err || `swamp exited with code ${code}`);
  }
  try {
    return JSON.parse(out);
  } catch {
    return out;
  }
}

export function textResult(data: unknown) {
  return { content: [{ type: "text" as const, text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }] };
}

// Model tools
server.tool("model_search", "Search and list models in the repository",
  { query: z.string().optional().describe("Filter models by name or type") },
  async (params: { query?: string }) => {
    const args = ["model", "search"];
    if (params.query) args.push(params.query);
    return textResult(await swamp(args));
  });

server.tool("model_get", "Get a model definition and current state",
  { name: z.string().describe("Model name") },
  async (params: { name: string }) => {
    return textResult(await swamp(["model", "get", params.name]));
  });

server.tool("model_type_search", "Search available model types",
  { query: z.string().describe("Search query") },
  async (params: { query: string }) => {
    return textResult(await swamp(["model", "type", "search", params.query]));
  });

server.tool("model_type_describe", "Describe a model type's schema and methods",
  { type: z.string().describe("Type identifier (e.g. @webframp/aws/ec2)") },
  async (params: { type: string }) => {
    return textResult(await swamp(["model", "type", "describe", params.type]));
  });

server.tool("model_method_run", "Execute a method on a model", {
  name: z.string().describe("Model name"),
  method: z.string().describe("Method to execute"),
  args: z.record(z.string()).optional().describe("Key-value arguments for the method"),
}, async (params: { name: string; method: string; args?: Record<string, string> }) => {
  const cmdArgs = ["model", "method", "run", params.name, params.method];
  if (params.args) {
    for (const [k, v] of Object.entries(params.args)) {
      cmdArgs.push("--set", `${k}=${v}`);
    }
  }
  return textResult(await swamp(cmdArgs));
});

server.tool("model_output", "Get the latest output data for a model",
  { name: z.string().describe("Model name") },
  async (params: { name: string }) => {
    return textResult(await swamp(["model", "output", params.name]));
  });

server.tool("model_validate", "Validate a model definition",
  { name: z.string().describe("Model name") },
  async (params: { name: string }) => {
    return textResult(await swamp(["model", "validate", params.name]));
  });

// Data tools
server.tool("data_query", "Query model data using CEL expressions",
  { expression: z.string().describe("CEL expression") },
  async (params: { expression: string }) => {
    return textResult(await swamp(["data", "query", params.expression]));
  });

// Workflow tools
server.tool("workflow_search", "List workflows in the repository",
  { query: z.string().optional().describe("Filter workflows") },
  async (params: { query?: string }) => {
    const args = ["workflow", "search"];
    if (params.query) args.push(params.query);
    return textResult(await swamp(args));
  });

server.tool("workflow_get", "Get a workflow definition",
  { id: z.string().describe("Workflow ID") },
  async (params: { id: string }) => {
    return textResult(await swamp(["workflow", "get", params.id]));
  });

server.tool("workflow_run", "Execute a workflow",
  { id: z.string().describe("Workflow ID") },
  async (params: { id: string }) => {
    return textResult(await swamp(["workflow", "run", params.id]));
  });

server.tool("workflow_validate", "Validate a workflow definition",
  { id: z.string().describe("Workflow ID") },
  async (params: { id: string }) => {
    return textResult(await swamp(["workflow", "validate", params.id]));
  });

// Extension tools
server.tool("extension_search", "Search the extension registry",
  { query: z.string().describe("Search query") },
  async (params: { query: string }) => {
    return textResult(await swamp(["extension", "search", params.query]));
  });

export { server };

// Start server when run directly
if (import.meta.main) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
