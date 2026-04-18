/**
 * MCP tool integration (future).
 *
 * On the server, register MCP endpoints on `CopilotRuntime` via `mcpServers`
 * and `createMCPClient` (see CopilotKit runtime docs). Client tools can be
 * mirrored here for type-safe namespacing.
 */
export type McpServerRef = {
  id: string;
  label: string;
  endpoint: string;
  status: "disconnected" | "connecting" | "ready";
};

export const mcpServersPlaceholder: McpServerRef[] = [
  {
    id: "ledger",
    label: "Ledger MCP",
    endpoint: "mcp://internal/ledger",
    status: "disconnected",
  },
  {
    id: "crm",
    label: "CRM MCP",
    endpoint: "mcp://internal/crm",
    status: "disconnected",
  },
];
