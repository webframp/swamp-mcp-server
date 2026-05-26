import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const server = new McpServer({
  name: "swamp",
  version: "0.1.0",
});

async function swamp(args: string[]): Promise<unknown> {
  const cmd = new Deno.Command("swamp", {
    args: [...args, "--json"],
    stdout: "piped",
    stderr: "piped",
    env: Deno.env.get("SWAMP_REPO_DIR")
      ? { SWAMP_REPO_DIR: Deno.env.get("SWAMP_REPO_DIR")! }
      : undefined,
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

function textResult(data: unknown) {
  return { content: [{ type: "text" as const, text: typeof data === "string" ? data : JSON.stringify(data, null, 2) }] };
}

// Model tools
server.tool("model_search", "Search and list models in the repository", { query: z.string().optional().describe("Filter models by name or type") }, async ({ query }) => {
  const args = ["model", "search"];
  if (query) args.push(query);
  return textResult(await swamp(args));
});

server.tool("model_get", "Get a model definition and current state", { name: z.string().describe("Model name") }, async ({ name }) => {
  return textResult(await swamp(["model", "get", name]));
});

server.tool("model_type_search", "Search available model types", { query: z.string().describe("Search query") }, async ({ query }) => {
  return textResult(await swamp(["model", "type", "search", query]));
});

server.tool("model_type_describe", "Describe a model type's schema and methods", { type: z.string().describe("Type identifier (e.g. @webframp/aws/ec2)") }, async ({ type }) => {
  return textResult(await swamp(["model", "type", "describe", type]));
});

server.tool("model_method_run", "Execute a method on a model", {
  name: z.string().describe("Model name"),
  method: z.string().describe("Method to execute"),
  args: z.record(z.string()).optional().describe("Key-value arguments for the method"),
}, async ({ name, method, args }) => {
  const cmdArgs = ["model", "method", "run", name, method];
  if (args) {
    for (const [k, v] of Object.entries(args)) {
      cmdArgs.push("--set", `${k}=${v}`);
    }
  }
  return textResult(await swamp(cmdArgs));
});

server.tool("model_output", "Get the latest output data for a model", { name: z.string().describe("Model name") }, async ({ name }) => {
  return textResult(await swamp(["model", "output", name]));
});

server.tool("model_validate", "Validate a model definition", { name: z.string().describe("Model name") }, async ({ name }) => {
  return textResult(await swamp(["model", "validate", name]));
});

// Data tools
server.tool("data_query", "Query model data using CEL expressions", { expression: z.string().describe("CEL expression") }, async ({ expression }) => {
  return textResult(await swamp(["data", "query", expression]));
});

// Workflow tools
server.tool("workflow_search", "List workflows in the repository", { query: z.string().optional().describe("Filter workflows") }, async ({ query }) => {
  const args = ["workflow", "search"];
  if (query) args.push(query);
  return textResult(await swamp(args));
});

server.tool("workflow_get", "Get a workflow definition", { id: z.string().describe("Workflow ID") }, async ({ id }) => {
  return textResult(await swamp(["workflow", "get", id]));
});

server.tool("workflow_run", "Execute a workflow", { id: z.string().describe("Workflow ID") }, async ({ id }) => {
  return textResult(await swamp(["workflow", "run", id]));
});

server.tool("workflow_validate", "Validate a workflow definition", { id: z.string().describe("Workflow ID") }, async ({ id }) => {
  return textResult(await swamp(["workflow", "validate", id]));
});

// Extension tools
server.tool("extension_search", "Search the extension registry", { query: z.string().describe("Search query") }, async ({ query }) => {
  return textResult(await swamp(["extension", "search", query]));
});

// Start server
const transport = new StdioServerTransport();
await server.connect(transport);
