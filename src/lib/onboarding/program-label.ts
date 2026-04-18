import type { EntityType } from "@/lib/onboarding/types";

/** Maps entity + product selection to header “Program” label for SCF onboarding. */
export function resolveScfProgramLabel(
  entity: EntityType | null,
  selectedProductId: string | null,
): string {
  if (!entity) return "—";
  const id =
    selectedProductId ??
    (entity === "buyer"
      ? "pay_fin"
      : entity === "supplier"
        ? "inv_disc"
        : "fund_part");
  const labels: Record<string, string> = {
    pay_fin: "Payables financing",
    inv_disc: "Invoice discounting",
    fund_part: "Funder participation",
  };
  return labels[id] ?? "—";
}
