import { redirect } from "next/navigation";
import { getSessionWithUser } from "@/lib/auth";
import { printfulConfigured, stripeConfigured } from "@/lib/settings";
import { AdminShell } from "@/components/admin/admin-shell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionWithUser();
  if (!user) redirect("/login?redirect=/admin");
  if (user.role !== "ADMIN") redirect("/account");

  const testMode = !stripeConfigured() || !printfulConfigured() || process.env.PRINTFUL_TEST_MODE !== "false";
  return (
    <AdminShell user={user} testMode={testMode}>
      {children}
    </AdminShell>
  );
}
