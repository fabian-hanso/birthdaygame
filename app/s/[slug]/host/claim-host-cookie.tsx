"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { claimHost } from "@/app/actions";

// Persistiert den per `?key=` mitgegebenen Host-Token einmalig als Cookie und
// räumt danach die URL auf, damit der geheime Token nicht dauerhaft in der
// Adressleiste/im Browser-Verlauf sichtbar bleibt.
export function ClaimHostCookie({ slug, token }: { slug: string; token: string }) {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    claimHost(slug, token).then(() => {
      router.replace(pathname);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
