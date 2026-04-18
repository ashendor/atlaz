/**
 * Shared A2UI rules for all agents — when to emit blocks vs text-only.
 */

export const A2UI_RULES_FOR_AGENTS = `A2UI right panel rules:
- Return A2UI blocks when the user must do something (authenticate, pick a role, submit a form, choose a programme, create an invoice).
- Use short informational notices (workspace_notice) for warnings or success states.
- Put user-facing narrative in the structured \`commentary\` array (with correct \`agent\` and \`type\`), not only in free text — use tables or forms on the right for data entry or lists.
- Supported block kinds include: workspace_auth (login/signup/forgot), entity_selector (buyer/supplier/funder), workspace_notice, product_cards (programme launcher), form, table, and related workspace blocks parsed by the renderer.
- Do not embed markdown in block payloads; use plain strings.
- When unsure, return at least one guidance commentary line and a minimal workspace_notice on the right.`;
