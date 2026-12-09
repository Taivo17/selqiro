import { redirect } from "next/navigation";

// V1 is retired. This route cannot mount the former client or run its writes.
export default function RetiredV1Route() {
  redirect("/v2/messages");
}
