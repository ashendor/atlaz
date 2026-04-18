/**
 * Emitted by {@link DynamicRenderer} for host / agent wiring.
 */
export type DynamicUIAction =
  | {
      action: "submit";
      blockId: string;
      fieldValues: Record<string, string | number | undefined>;
    }
  | { action: "approve"; blockId: string }
  | { action: "reject"; blockId: string }
  | { action: "request_changes"; blockId: string }
  | { action: "upload"; blockId: string; fileCount: number }
  | { action: "checklist_ack"; blockId: string };
