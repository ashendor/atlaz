import OpenAI from "openai";

/** Defaults target a local Ollama OpenAI-compatible server (`ollama serve`). */
const DEFAULT_BASE_URL = "http://localhost:11434/v1";
const DEFAULT_API_KEY = "ollama";
/** Default matches a typical local Ollama library; override with `OPENAI_MODEL`. */
const DEFAULT_MODEL = "qwen2.5:latest";

/**
 * When unset, populate `OPENAI_BASE_URL` / `OPENAI_API_KEY` so the official SDK,
 * CopilotKit’s `@ai-sdk/openai` stack, and `createOpenAIClient()` all agree.
 * For OpenAI Cloud, set both explicitly in `.env.local`.
 */
function applyDefaultOpenAIEnv(): void {
  if (typeof process === "undefined" || !process.env) return;
  if (!process.env.OPENAI_BASE_URL?.trim()) {
    process.env.OPENAI_BASE_URL = DEFAULT_BASE_URL;
  }
  if (!process.env.OPENAI_API_KEY?.trim()) {
    process.env.OPENAI_API_KEY = DEFAULT_API_KEY;
  }
}

applyDefaultOpenAIEnv();

/**
 * Resolved Chat Completions `model` id (Ollama tag, e.g. `qwen2.5:latest`, or OpenAI id when using cloud).
 */
export function resolveOpenAIChatModel(): string {
  return (
    process.env.OPENAI_MODEL?.trim() ||
    process.env.OPENAI_CHAT_MODEL?.trim() ||
    process.env.OPENAI_DEFAULT_MODEL?.trim() ||
    DEFAULT_MODEL
  );
}

export function getOpenAIClientConfig(): {
  baseURL: string;
  apiKey: string;
} {
  return {
    baseURL: process.env.OPENAI_BASE_URL?.trim() || DEFAULT_BASE_URL,
    apiKey: process.env.OPENAI_API_KEY?.trim() || DEFAULT_API_KEY,
  };
}

/** Official OpenAI SDK client — same constructor for OpenAI Cloud and Ollama’s `/v1` API. */
export function createOpenAIClient(): OpenAI {
  const { baseURL, apiKey } = getOpenAIClientConfig();
  return new OpenAI({ baseURL, apiKey });
}

/**
 * CopilotKit `BuiltInAgent` model string: `openai/<modelId>`.
 * `@ai-sdk/openai` picks up `OPENAI_BASE_URL` / `OPENAI_API_KEY` from the environment;
 * we also pass `apiKey` explicitly so the `ollama` fallback matches `createOpenAIClient`.
 */
export function resolveCopilotKitOpenAIModelString(): string {
  return `openai/${resolveOpenAIChatModel()}`;
}
