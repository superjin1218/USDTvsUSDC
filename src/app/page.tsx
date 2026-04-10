import { DashboardView } from "@/components/dashboard/dashboard-view";
import { getDashboardSnapshot } from "@/lib/dashboard-data";

export const dynamic = "force-dynamic";

export default async function Home() {
  const snapshot = await getDashboardSnapshot();
  const renderedAt = new Date().toISOString();

  return <DashboardView snapshot={snapshot} renderedAt={renderedAt} />;
}
