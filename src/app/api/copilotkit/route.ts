import {
  CopilotRuntime,
  copilotRuntimeNextJSAppRouterEndpoint,
} from "@copilotkit/runtime";
import { BuiltInAgent } from "@copilotkit/runtime/v2";
import {
  getOpenAIClientConfig,
  resolveCopilotKitOpenAIModelString,
} from "@/lib/integrations/openai-client";

/**
 * CopilotKit runtime (AG-UI transport + orchestration).
 *
 * AG-UI: Agent/User event streaming is handled inside this endpoint via the
 * CopilotKit runtime’s SSE pipeline. Client-side, `@copilotkit/react-core`
 * consumes the same protocol — swap/adapt transport here if you introduce a
 * custom AG-UI gateway or WebSocket fan-out later.
 *
 * MCP: Register MCP servers on `BuiltInAgent` / `CopilotRuntime` when ready
 * (see `src/lib/integrations/mcp.ts`).
 *
 * A2UI: Enable `middlewares.a2ui` on the v2 runtime when wiring agent surfaces.
 */
const copilotRuntime = new CopilotRuntime({
  agents: {
    default: new BuiltInAgent({
      /** Uses `OPENAI_BASE_URL` / `OPENAI_API_KEY` via `@ai-sdk/openai` + explicit key fallback. */
      model: resolveCopilotKitOpenAIModelString(),
      apiKey: getOpenAIClientConfig().apiKey,
    }),
  },
});

const { handleRequest } = copilotRuntimeNextJSAppRouterEndpoint({
  runtime: copilotRuntime,
  endpoint: "/api/copilotkit",
});

export const maxDuration = 120;

export const GET = handleRequest;
export const POST = handleRequest;
export const OPTIONS = handleRequest;
