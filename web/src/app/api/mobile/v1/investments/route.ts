import { requireMobileUser, json, investmentIdsFor } from "@/lib/mobile/api";
import { batchSummaries } from "@/lib/mobile/batches";

export const runtime = "nodejs";

/** The user's batches (as investor, farmer or steward), newest first. */
export async function GET() {
  const user = await requireMobileUser();
  if (user instanceof Response) return user;
  const ids = await investmentIdsFor(user);
  return json({ investments: await batchSummaries(ids, user.role) });
}
