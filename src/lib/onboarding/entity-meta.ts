import type { EntityType } from "@/lib/onboarding/types";

export const entityDisplayName: Record<EntityType, string> = {
  buyer: "Meridian Procurement Ltd",
  supplier: "Northwind Components SAS",
  funder: "Apex Trade Finance Bank",
};

export const entityShortLabel: Record<EntityType, string> = {
  buyer: "Buyer",
  supplier: "Supplier",
  funder: "Funder",
};
