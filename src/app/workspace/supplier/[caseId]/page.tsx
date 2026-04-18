import { redirect } from "next/navigation";

/** Legacy URL — everything lives on `/workspace` now. */
export default async function SupplierCaseRedirectPage({
  params,
}: {
  params: Promise<{ caseId: string }>;
}) {
  const { caseId } = await params;
  redirect(`/workspace`);
}
