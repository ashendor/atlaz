/**
 * Quick Chat Completions check against the configured OpenAI-compatible endpoint
 * (default: Ollama at http://localhost:11434/v1). Run with Ollama running:
 *   ollama serve
 *   ollama pull qwen2.5   # or set OPENAI_MODEL to a tag you already have
 *   npm run verify:llm
 */
import OpenAI from "openai";

const baseURL =
  process.env.OPENAI_BASE_URL?.trim() || "http://localhost:11434/v1";
const apiKey = process.env.OPENAI_API_KEY?.trim() || "ollama";
const model =
  process.env.OPENAI_MODEL?.trim() ||
  process.env.OPENAI_CHAT_MODEL?.trim() ||
  process.env.OPENAI_DEFAULT_MODEL?.trim() ||
  "qwen2.5:latest";

const client = new OpenAI({ baseURL, apiKey });

try {
  const completion = await client.chat.completions.create({
    model,
    messages: [{ role: "user", content: "Hello" }],
    max_tokens: 32,
  });

  const text = completion.choices[0]?.message?.content?.trim();
  console.log(`[verify:llm] baseURL=${baseURL} model=${model}`);
  console.log(`[verify:llm] reply: ${text ?? "(empty)"}`);
} catch (e) {
  console.error("[verify:llm] request failed:", e?.message ?? e);
  console.error(
    "Hint: run `ollama serve`, `ollama pull " + model + "`, then retry.",
  );
  process.exit(1);
}
