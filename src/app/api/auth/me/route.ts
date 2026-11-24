import { getSessionWithUser } from "@/lib/auth";
import { jsonOk } from "@/lib/api";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSessionWithUser();
  return jsonOk({ user });
}
