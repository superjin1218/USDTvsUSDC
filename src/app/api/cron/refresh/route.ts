import { revalidateTag } from "next/cache";

import {
  DASHBOARD_TAG,
  getDashboardSnapshot,
} from "@/lib/dashboard-data";

export const runtime = "nodejs";

function isAuthorized(request: Request) {
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    return false;
  }

  const authorization = request.headers.get("authorization");
  return authorization === `Bearer ${cronSecret}`;
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  revalidateTag(DASHBOARD_TAG, "max");
  const snapshot = await getDashboardSnapshot();

  return Response.json({
    ok: true,
    generatedAt: snapshot.generatedAt,
    comparedCoins: snapshot.comparedCoins.map((coin) => coin.symbol.toUpperCase()),
  });
}
