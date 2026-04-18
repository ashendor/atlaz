import { parseA2UIPayload } from "@/lib/a2ui/schema";
import type { A2UIBlock } from "@/lib/a2ui/schema";

/**
 * Parse a JSON string (e.g. from an AG-UI CUSTOM / A2UI channel) into
 * validated blocks. Invalid payloads yield an empty list.
 */
export function parseA2UIJsonString(json: string): A2UIBlock[] {
  try {
    const value: unknown = JSON.parse(json);
    return parseA2UIPayload(value);
  } catch {
    return [];
  }
}
