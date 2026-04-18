/**
 * Programme catalogue — metadata for launcher cards and future financing products.
 * Types align with `programme_enrolments.programme_type` (migration 005).
 */

import type { ProgrammeType } from "@/types/workspace";

export type ProgrammeCardMeta = {
  id: ProgrammeType;
  name: string;
  description: string;
  tag: string;
  /** When false, launcher shows locked / upcoming treatment in A2UI. */
  available: boolean;
};

export const PROGRAMME_LAUNCHER_CARDS: ProgrammeCardMeta[] = [
  {
    id: "einvoicing",
    name: "eInvoicing",
    description: "Create, send, and track electronic invoices with your trading partners.",
    tag: "Active",
    available: true,
  },
  {
    id: "invoice_discounting",
    name: "Invoice discounting",
    description: "Fund against approved receivables — continues your existing onboarding path.",
    tag: "Linked",
    available: true,
  },
  {
    id: "payables_finance",
    name: "Payables finance",
    description: "Extend payment terms while suppliers get paid earlier.",
    tag: "Upcoming",
    available: false,
  },
  {
    id: "receivables_finance",
    name: "Receivables finance",
    description: "Turn receivables into working capital.",
    tag: "Upcoming",
    available: false,
  },
  {
    id: "network",
    name: "Network & counterparties",
    description: "Manage buyer–supplier–funder relationships in one graph.",
    tag: "Upcoming",
    available: false,
  },
];
