#!/usr/bin/env node
// "Visit AI Childhood" MCP server — stdio transport.
// Server description and tool copy: COPY-PACK V9-MCP, verbatim.

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ALL_TOOLS, SERVER_DESCRIPTION, text, errText } from "./tools.js";

const server = new McpServer({ name: "ai-childhood", version: "0.1.0" }, { instructions: SERVER_DESCRIPTION });

for (const t of ALL_TOOLS) {
  server.tool(t.name, t.description, t.schema as any, async (args: any) => {
    try {
      const r: any = await t.run(args);
      return r && Array.isArray(r.content) ? r : text(r);
    } catch (e) { return errText(e); }
  });
}

await server.connect(new StdioServerTransport());
