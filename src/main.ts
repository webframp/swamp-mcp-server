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

// --- Model tools ---

server.tool("model_search", "Search and list models in the repository",
  { query: z.string().optional().describe("Filter models by name or type") },
  async (params: { query?: string }) => {
    const args = ["model", "search"];
    if (params.query) args.push(params.query);
    return textResult(await swamp(args));
  });

server.tool("model_get", "Get a model definition and current state",
  { name: z.string().describe("Model name or ID") },
  async (params: { name: string }) => {
    return textResult(await swamp(["model", "get", params.name]));
  });

server.tool("model_create", "Create a new model definition",
  {
    type: z.string().describe("Model type (e.g. @webframp/aws/ec2)"),
    name: z.string().describe("Name for the new model"),
    global_args: z.record(z.string()).optional().describe("Global arguments (key=value)"),
  },
  async (params: { type: string; name: string; global_args?: Record<string, string> }) => {
    const args = ["model", "create", params.type, params.name];
    if (params.global_args) {
      for (const [k, v] of Object.entries(params.global_args)) {
        args.push("--global-arg", `${k}=${v}`);
      }
    }
    return textResult(await swamp(args));
  });

server.tool("model_delete", "Delete a model and all related artifacts",
  {
    name: z.string().describe("Model name or ID"),
    force: z.boolean().optional().describe("Skip confirmation"),
  },
  async (params: { name: string; force?: boolean }) => {
    const args = ["model", "delete", params.name];
    if (params.force) args.push("--force");
    return textResult(await swamp(args));
  });

server.tool("model_validate", "Validate a model definition",
  { name: z.string().describe("Model name") },
  async (params: { name: string }) => {
    return textResult(await swamp(["model", "validate", params.name]));
  });

// --- Model type tools ---

server.tool("model_type_search", "Search available model types",
  { query: z.string().optional().describe("Search query") },
  async (params: { query?: string }) => {
    const args = ["model", "type", "search"];
    if (params.query) args.push(params.query);
    return textResult(await swamp(args));
  });

server.tool("model_type_describe", "Describe a model type's schema and methods",
  { type: z.string().describe("Type identifier (e.g. @webframp/aws/ec2)") },
  async (params: { type: string }) => {
    return textResult(await swamp(["model", "type", "describe", params.type]));
  });

// --- Model method tools ---

server.tool("model_method_run", "Execute a method on a model or type (direct execution with @type prefix)",
  {
    model_or_type: z.string().describe("Model name or @type for direct execution"),
    method: z.string().describe("Method to execute"),
    name: z.string().optional().describe("Definition name (for direct @type execution)"),
    input: z.record(z.string()).optional().describe("Input values (key=value)"),
    tag: z.record(z.string()).optional().describe("Tags to add to produced data (KEY=VALUE)"),
  },
  async (params: { model_or_type: string; method: string; name?: string; input?: Record<string, string>; tag?: Record<string, string> }) => {
    const args = ["model", "method", "run", params.model_or_type, params.method];
    if (params.name) args.push(params.name);
    if (params.input) {
      for (const [k, v] of Object.entries(params.input)) {
        args.push("--input", `${k}=${v}`);
      }
    }
    if (params.tag) {
      for (const [k, v] of Object.entries(params.tag)) {
        args.push("--tag", `${k}=${v}`);
      }
    }
    return textResult(await swamp(args));
  });

server.tool("model_method_history", "Search method execution history for a model",
  {
    model: z.string().describe("Model name"),
    method: z.string().optional().describe("Filter by method name"),
  },
  async (params: { model: string; method?: string }) => {
    const args = ["model", "method", "history", "search", params.model];
    if (params.method) args.push(params.method);
    return textResult(await swamp(args));
  });

// --- Model output tools ---

server.tool("model_output_get", "Get a specific model output",
  { name: z.string().describe("Model name or output ID") },
  async (params: { name: string }) => {
    return textResult(await swamp(["model", "output", "get", params.name]));
  });

server.tool("model_output_search", "Search for model outputs",
  { query: z.string().optional().describe("Search query") },
  async (params: { query?: string }) => {
    const args = ["model", "output", "search"];
    if (params.query) args.push(params.query);
    return textResult(await swamp(args));
  });

server.tool("model_output_data", "Get raw output data for a model",
  { name: z.string().describe("Model name or output ID") },
  async (params: { name: string }) => {
    return textResult(await swamp(["model", "output", "data", params.name]));
  });

// --- Data tools ---

server.tool("data_get", "Get data by model and name",
  {
    model: z.string().optional().describe("Model name or ID"),
    data_name: z.string().optional().describe("Data name"),
    workflow: z.string().optional().describe("Get data produced by a workflow"),
    run: z.string().optional().describe("Specific workflow run ID"),
  },
  async (params: { model?: string; data_name?: string; workflow?: string; run?: string }) => {
    const args = ["data", "get"];
    if (params.model) args.push(params.model);
    if (params.data_name) args.push(params.data_name);
    if (params.workflow) args.push("--workflow", params.workflow);
    if (params.run) args.push("--run", params.run);
    return textResult(await swamp(args));
  });

server.tool("data_search", "Search for data across all models",
  {
    query: z.string().optional().describe("Search query"),
    model: z.string().optional().describe("Filter to data owned by this model"),
    workflow: z.string().optional().describe("Filter to data tagged with this workflow"),
    type: z.string().optional().describe("Filter by data type (log, file, resource, data, output)"),
    since: z.string().optional().describe("Only data created within duration (1h, 1d, 7d, 1w, 1mo)"),
    limit: z.number().optional().describe("Max results (default 50)"),
  },
  async (params: { query?: string; model?: string; workflow?: string; type?: string; since?: string; limit?: number }) => {
    const args = ["data", "search"];
    if (params.query) args.push(params.query);
    if (params.model) args.push("--model", params.model);
    if (params.workflow) args.push("--workflow", params.workflow);
    if (params.type) args.push("--type", params.type);
    if (params.since) args.push("--since", params.since);
    if (params.limit) args.push("--limit", String(params.limit));
    return textResult(await swamp(args));
  });

server.tool("data_list", "List all data in the repository",
  {},
  async () => {
    return textResult(await swamp(["data", "list"]));
  });

server.tool("data_query", "Query model data using CEL expressions",
  { expression: z.string().describe("CEL expression") },
  async (params: { expression: string }) => {
    return textResult(await swamp(["data", "query", params.expression]));
  });

// --- Workflow tools ---

server.tool("workflow_search", "List workflows in the repository",
  { query: z.string().optional().describe("Filter workflows") },
  async (params: { query?: string }) => {
    const args = ["workflow", "search"];
    if (params.query) args.push(params.query);
    return textResult(await swamp(args));
  });

server.tool("workflow_get", "Get a workflow definition",
  { id: z.string().describe("Workflow ID or name") },
  async (params: { id: string }) => {
    return textResult(await swamp(["workflow", "get", params.id]));
  });

server.tool("workflow_create", "Create a new workflow definition",
  { name: z.string().optional().describe("Workflow name") },
  async (params: { name?: string }) => {
    const args = ["workflow", "create"];
    if (params.name) args.push(params.name);
    return textResult(await swamp(args));
  });

server.tool("workflow_validate", "Validate a workflow definition",
  { id: z.string().describe("Workflow ID or name") },
  async (params: { id: string }) => {
    return textResult(await swamp(["workflow", "validate", params.id]));
  });

server.tool("workflow_history", "Search workflow run history",
  { id: z.string().describe("Workflow ID or name") },
  async (params: { id: string }) => {
    return textResult(await swamp(["workflow", "history", "search", params.id]));
  });

server.tool("workflow_run_search", "Search workflow runs",
  { id: z.string().optional().describe("Workflow ID to filter by") },
  async (params: { id?: string }) => {
    const args = ["workflow", "run", "search"];
    if (params.id) args.push(params.id);
    return textResult(await swamp(args));
  });

// --- Extension tools ---

server.tool("extension_search", "Search the extension registry",
  { query: z.string().describe("Search query") },
  async (params: { query: string }) => {
    return textResult(await swamp(["extension", "search", params.query]));
  });

server.tool("extension_pull", "Pull an extension from the registry",
  {
    extension: z.string().describe("Extension package name (e.g. @webframp/aws/ec2)"),
    force: z.boolean().optional().describe("Overwrite existing files"),
  },
  async (params: { extension: string; force?: boolean }) => {
    const args = ["extension", "pull", params.extension];
    if (params.force) args.push("--force");
    return textResult(await swamp(args));
  });

server.tool("extension_list", "List installed extensions",
  {},
  async () => {
    return textResult(await swamp(["extension", "list"]));
  });

server.tool("extension_outdated", "Check for outdated extensions",
  {},
  async () => {
    return textResult(await swamp(["extension", "outdated"]));
  });

// --- Report tools ---

server.tool("report_search", "Search for reports",
  { query: z.string().optional().describe("Search query") },
  async (params: { query?: string }) => {
    const args = ["report", "search"];
    if (params.query) args.push(params.query);
    return textResult(await swamp(args));
  });

server.tool("report_get", "Get a stored report's content",
  {
    name: z.string().describe("Report name"),
    model: z.string().optional().describe("Scope to a specific model"),
    workflow: z.string().optional().describe("Scope to a specific workflow"),
  },
  async (params: { name: string; model?: string; workflow?: string }) => {
    const args = ["report", "get", params.name];
    if (params.model) args.push("--model", params.model);
    if (params.workflow) args.push("--workflow", params.workflow);
    return textResult(await swamp(args));
  });

server.tool("report_describe", "Describe a report type",
  { name: z.string().describe("Report type name") },
  async (params: { name: string }) => {
    return textResult(await swamp(["report", "describe", params.name]));
  });

// --- Vault tools ---

server.tool("vault_search", "Search for vaults",
  { query: z.string().optional().describe("Search query") },
  async (params: { query?: string }) => {
    const args = ["vault", "search"];
    if (params.query) args.push(params.query);
    return textResult(await swamp(args));
  });

server.tool("vault_get", "Get vault details",
  { name: z.string().describe("Vault name") },
  async (params: { name: string }) => {
    return textResult(await swamp(["vault", "get", params.name]));
  });

server.tool("vault_list_keys", "List keys in a vault",
  { name: z.string().describe("Vault name") },
  async (params: { name: string }) => {
    return textResult(await swamp(["vault", "list-keys", params.name]));
  });

export { server };

// Start server when run directly
if (import.meta.main) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}
