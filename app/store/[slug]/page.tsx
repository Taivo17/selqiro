import { notFound, redirect } from "next/navigation";
import { retiredV1DetailHref } from "../../../src/features/v2-shell/model/retiredV1Route";

export default async function RetiredV1DetailRoute({ params }: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const destination = retiredV1DetailHref("profile", slug);
  if (!destination) notFound();
  redirect(destination);
}
