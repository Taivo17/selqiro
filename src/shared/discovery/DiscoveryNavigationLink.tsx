"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, type ComponentProps } from "react";
import { discoveryNavigationUrl } from "./discoveryLocation";

type Props = Omit<ComponentProps<typeof Link>, "href"> & {href: string};

function CurrentDiscoveryLink(props: Props) {
  const pathname = usePathname();
  const params = useSearchParams();
  const href = discoveryNavigationUrl(pathname, props.href, new URLSearchParams(params?.toString() ?? ""));
  return <Link {...props} href={href} />;
}

/** The shared shell stays statically renderable; only these search links read the current query. */
export default function DiscoveryNavigationLink(props: Props) {
  if (!["/v2", "/v2/products", "/v2/services", "/v2/jobs"].includes(props.href)) return <Link {...props} />;
  return <Suspense fallback={<Link {...props} />}><CurrentDiscoveryLink {...props} /></Suspense>;
}
