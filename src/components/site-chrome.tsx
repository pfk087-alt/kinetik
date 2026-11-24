"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "./site-header";
import { SiteFooter } from "./site-footer";
import type { SessionUser } from "@/lib/auth";
import type { CompanyInfo } from "@/lib/company";

export function SiteChrome({
  user,
  testMode,
  company,
  children,
}: {
  user: SessionUser | null;
  testMode: boolean;
  company: CompanyInfo;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  if (isAdmin) return <main className="min-h-screen">{children}</main>;

  return (
    <>
      <SiteHeader user={user} testMode={testMode} />
      <main className="min-h-[60vh]">{children}</main>
      <SiteFooter company={company} />
    </>
  );
}
