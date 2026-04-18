/**
 * Avatar initials and display strings for workspace chrome.
 */

export function workspaceAccountInitials(
  displayName: string | null | undefined,
  email: string | null | undefined,
): string {
  const n = displayName?.trim();
  if (n) {
    const parts = n.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      const a = parts[0]!.charAt(0);
      const b = parts[parts.length - 1]!.charAt(0);
      return `${a}${b}`.toUpperCase();
    }
    return n.slice(0, 2).toUpperCase();
  }
  const e = email?.trim();
  if (e) {
    const local = e.split("@")[0] ?? e;
    return local.slice(0, 2).toUpperCase();
  }
  return "?";
}

export function workspaceAccountLabel(
  displayName: string | null | undefined,
  email: string | null | undefined,
): string {
  const n = displayName?.trim();
  if (n) return n;
  const e = email?.trim();
  if (e) return e;
  return "Account";
}
