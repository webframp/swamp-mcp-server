# swamp-mcp-server

**2025-7-25: Repo Archived. If you're using MCP with swamp, ask yourself why you need it still**

An MCP (Model Context Protocol) server that exposes [swamp](https://github.com/systeminit/swamp) operations as structured tool calls. Enables AI agents and editors to interact with swamp repositories without constructing CLI commands.

## Requirements

- [Deno](https://deno.land/) >= 2.0
- [swamp](https://github.com/systeminit/swamp) CLI installed and on PATH

## Usage

```bash
deno task start
```

Or run directly:

```bash
deno run --allow-run=swamp --allow-read --allow-env src/main.ts
```

### Environment Variables

- `SWAMP_REPO_DIR` — Path to the swamp repository (defaults to cwd)

## Available Tools

### Models
- `model_search` — Search and list models
- `model_get` — Get model definition and state
- `model_type_search` — Search available model types
- `model_type_describe` — Describe a type's schema and methods
- `model_method_run` — Execute a method on a model
- `model_output` — Get latest output data
- `model_validate` — Validate a model definition

### Data
- `data_query` — Query model data using CEL expressions

### Workflows
- `workflow_search` — List workflows
- `workflow_get` — Get workflow definition
- `workflow_run` — Execute a workflow
- `workflow_validate` — Validate a workflow

### Extensions
- `extension_search` — Search the extension registry

## Integration

This server communicates over stdio using JSON-RPC 2.0 per the [MCP specification](https://modelcontextprotocol.io). It is designed to be spawned by MCP clients such as:

- [Kiro](https://kiro.dev) (via the [swamp-power](https://github.com/webframp/swamp-power))
- Claude Desktop
- Any MCP-compatible editor (JetBrains, Zed, etc.)

## License

MIT
