"use server";

import { updateTag } from "next/cache";

import { DASHBOARD_TAG } from "@/lib/dashboard-data";

// Manual "Refresh data" button handler. `updateTag` immediately expires the
// tagged fetch cache (CoinGecko + DefiLlama) so the next render of the
// force-dynamic homepage fetches fresh live data instead of serving the
// stale cached snapshot. Server-Action-only API (read-your-own-writes).
export async function refreshDashboard() {
  updateTag(DASHBOARD_TAG);
}
