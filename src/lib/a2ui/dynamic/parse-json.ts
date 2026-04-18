import { parseDynamicBlocks } from "@/lib/a2ui/dynamic/parse";
import type { DynamicBlock } from "@/lib/a2ui/dynamic/types";

/** Parse a JSON string from an agent SSE / tool payload into blocks. */
export function parseDynamicJsonString(json: string): DynamicBlock[] {
  try {
    const value: unknown = JSON.parse(json);
    return parseDynamicBlocks(value);
  } catch {
    return [];
  }
}
