import { notFound, redirect } from "next/navigation";
import { retiredV1DetailHref } from "../../../src/features/v2-shell/model/retiredV1Route";

export default async function RetiredV1DetailRoute({ params }: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const destination = retiredV1DetailHref("listing", id);
  if (!destination) notFound();
  redirect(destination);
}
