import type { A2UIField } from "@/lib/a2ui/schema";
import type { EntityType } from "@/lib/onboarding/types";

export function profileFormFields(entity: EntityType): A2UIField[] {
  switch (entity) {
    case "buyer":
      return [
        {
          id: "company",
          label: "Company name",
          type: "text",
          value: "Meridian Procurement Ltd",
        },
        {
          id: "reg",
          label: "Registration number",
          type: "text",
          value: "UK-0849213",
        },
        {
          id: "country",
          label: "Country",
          type: "select",
          value: "United Kingdom",
          options: ["United Kingdom", "Germany", "Netherlands", "Singapore"],
        },
        {
          id: "turnover",
          label: "Annual turnover (USD)",
          type: "number",
          value: 1_240_000_000,
        },
        {
          id: "proc_vol",
          label: "Annual procurement volume (USD)",
          type: "number",
          value: 890_000_000,
        },
      ];
    case "supplier":
      return [
        {
          id: "company",
          label: "Company name",
          type: "text",
          value: "Northwind Components SAS",
        },
        {
          id: "industry",
          label: "Industry",
          type: "select",
          value: "Industrial components",
          options: [
            "Industrial components",
            "Electronics",
            "Food & beverage",
            "Logistics",
          ],
        },
        {
          id: "buyers",
          label: "Anchored buyer relationships",
          type: "text",
          value: "Meridian Procurement Ltd; Helios Automotive GmbH",
        },
        {
          id: "inv_vol",
          label: "Annual invoice volume (USD)",
          type: "number",
          value: 42_000_000,
        },
        {
          id: "ticket",
          label: "Average ticket size (USD)",
          type: "number",
          value: 185_000,
        },
      ];
    case "funder":
      return [
        {
          id: "name",
          label: "Institution name",
          type: "text",
          value: "Apex Trade Finance Bank",
        },
        {
          id: "jurisdiction",
          label: "Primary jurisdiction",
          type: "select",
          value: "United Kingdom",
          options: ["United Kingdom", "Luxembourg", "Singapore", "UAE"],
        },
        {
          id: "capacity",
          label: "Lending capacity (USD)",
          type: "number",
          value: 5_000_000_000,
        },
        {
          id: "products",
          label: "Supported products",
          type: "text",
          value: "Reverse factoring, distributor finance, payables",
        },
        {
          id: "appetite",
          label: "Risk appetite",
          type: "select",
          value: "Investment grade + strong sub-IG",
          options: [
            "Investment grade only",
            "Investment grade + strong sub-IG",
            "Broad SME",
          ],
        },
      ];
  }
}
