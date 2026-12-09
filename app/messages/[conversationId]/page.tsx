import { notFound, redirect } from "next/navigation";
import { retiredV1DetailHref } from "../../../src/features/v2-shell/model/retiredV1Route";

export default async function RetiredV1DetailRoute({ params }: {
  params: Promise<{ conversationId: string }>;
}) {
  const { conversationId } = await params;
  const destination = retiredV1DetailHref("message", conversationId);
  if (!destination) notFound();
  redirect(destination);
}
