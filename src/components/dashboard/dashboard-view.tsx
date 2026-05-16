"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRightLeft,
  Coins,
  RefreshCw,
  ShieldAlert,
  TrendingUp,
} from "lucide-react";

import { refreshDashboard } from "@/app/actions";
import {
  type DashboardSnapshot,
  type PairCoinKey,
  type PairCoinSummary,
  type PegStatus,
  type WindowKey,
} from "@/lib/dashboard-data";
import {
  formatAgoHours,
  formatCurrencyCompact,
  formatLongDate,
  formatPercent,
  formatPercentPlain,
  formatTimestamp,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const STALE_THRESHOLD_HOURS = 36;

type DashboardViewProps = {
  snapshot: DashboardSnapshot;
  renderedAt: string;
};

type CoinPairRecord = Record<PairCoinKey, PairCoinSummary>;

function getPegBadgeTone(status: PegStatus) {
  switch (status) {
    case "Elevated":
      return "bg-[rgba(240,68,82,0.12)] text-[#d22030]";
    case "Watch":
      return "bg-[rgba(254,152,0,0.14)] text-[#f57800]";
    default:
      return "bg-[rgba(3,178,108,0.12)] text-[#027648]";
  }
}

function getToneClasses(tone: "blue" | "green" | "neutral") {
  if (tone === "blue") {
    return "border-[#dbeaff] bg-[linear-gradient(180deg,#ffffff_0%,#f7fbff_100%)]";
  }

  if (tone === "green") {
    return "border-[rgba(3,178,108,0.18)] bg-[linear-gradient(180deg,#ffffff_0%,#f5fcf8_100%)]";
  }

  return "border-[#e8eef5] bg-[linear-gradient(180deg,#ffffff_0%,#fafcff_100%)]";
}

function getLeadingKey(usdcValue: number, usdtValue: number): PairCoinKey {
  return usdcValue >= usdtValue ? "usdc" : "usdt";
}

function formatSignedCompactCurrency(value: number) {
  if (value === 0) {
    return "$0";
  }

  return `${value > 0 ? "+" : "-"}${formatCurrencyCompact(Math.abs(value))}`;
}

function formatSignedCompactPercent(value: number) {
  if (Math.abs(value) < 0.005) {
    return "0%";
  }

  return formatPercent(value, 1);
}

function MetricCard({
  label,
  value,
  context,
  icon: Icon,
}: {
  label: string;
  value: string;
  context: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}) {
  return (
    <Card className="border-white/80 bg-white/92 shadow-[0_22px_52px_-34px_rgba(25,31,40,0.24)]">
      <CardContent className="space-y-3 p-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-[#6b7684]">{label}</p>
          <Icon className="h-5 w-5 text-[#3182f6]" />
        </div>
        <div className="space-y-1">
          <p className="text-2xl font-semibold tracking-tight text-[#191f28]">
            {value}
          </p>
          <p className="text-sm text-[#4e5968]">{context}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function SignalCard({
  title,
  value,
  description,
  tone,
}: {
  title: string;
  value: string;
  description: string;
  tone: "blue" | "green" | "neutral";
}) {
  return (
    <Card
      className={cn(
        "shadow-[0_22px_52px_-38px_rgba(25,31,40,0.24)]",
        getToneClasses(tone)
      )}
    >
      <CardContent className="space-y-3 p-5">
        <p className="text-sm font-medium text-[#6b7684]">{title}</p>
        <p className="text-2xl font-semibold tracking-tight text-[#191f28]">
          {value}
        </p>
        <p className="text-sm leading-6 text-[#4e5968]">{description}</p>
      </CardContent>
    </Card>
  );
}

function CoinSummaryCard({
  coin,
  highlightedCoinKey,
  setHighlightedCoinKey,
}: {
  coin: PairCoinSummary;
  highlightedCoinKey: PairCoinKey | null;
  setHighlightedCoinKey: React.Dispatch<React.SetStateAction<PairCoinKey | null>>;
}) {
  const isHighlighted = highlightedCoinKey === coin.key;

  return (
    <Card
      className={cn(
        "border-white/80 bg-white/92 shadow-[0_24px_58px_-42px_rgba(25,31,40,0.28)] transition-all",
        isHighlighted && "ring-2 ring-[#c9e2ff]"
      )}
      onMouseEnter={() => setHighlightedCoinKey(coin.key)}
      onMouseLeave={() => setHighlightedCoinKey(null)}
    >
      <CardContent className="space-y-5 p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="relative h-12 w-12 overflow-hidden rounded-2xl bg-white">
              <Image
                src={coin.image}
                alt={coin.name}
                fill
                sizes="48px"
                className="object-cover"
              />
            </div>
            <div>
              <p className="text-lg font-semibold tracking-tight text-[#191f28]">
                {coin.symbol.toUpperCase()}
              </p>
              <p className="text-sm text-[#6b7684]">{coin.name}</p>
            </div>
          </div>
          <Badge
            className={cn(
              "rounded-full px-3 py-1 shadow-none",
              getPegBadgeTone(coin.pegStatus)
            )}
          >
            {coin.pegStatus}
          </Badge>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-[22px] border border-[#eef2f6] bg-[#fbfdff] p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-[#8b95a1]">
              Market cap
            </p>
            <p className="mt-2 text-xl font-semibold text-[#191f28]">
              {formatCurrencyCompact(coin.marketCap)}
            </p>
            <p className="mt-1 text-sm text-[#4e5968]">
              {formatPercentPlain(coin.marketShareOfPair)} of the pair
            </p>
          </div>
          <div className="rounded-[22px] border border-[#eef2f6] bg-[#fbfdff] p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-[#8b95a1]">
              Latest issuance
            </p>
            <p className="mt-2 text-xl font-semibold text-[#191f28]">
              {formatSignedCompactCurrency(coin.currentIssuance)}
            </p>
            <p className="mt-1 text-sm text-[#4e5968]">
              From the latest daily snapshot
            </p>
          </div>
          <div className="rounded-[22px] border border-[#eef2f6] bg-[#fbfdff] p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-[#8b95a1]">
              Trading activity
            </p>
            <p className="mt-2 text-xl font-semibold text-[#191f28]">
              {formatCurrencyCompact(coin.volume24h)}
            </p>
            <p className="mt-1 text-sm text-[#4e5968]">Current 24h proxy volume</p>
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          {(["90d", "1y"] as const).map((windowKey) => {
            const windowStats = coin.windows[windowKey];

            return (
              <div
                key={windowKey}
                className="rounded-[24px] border border-[#eef2f6] bg-[linear-gradient(180deg,#ffffff_0%,#fbfdff_100%)] p-4"
              >
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-semibold text-[#191f28]">
                    {windowStats.label} score
                  </p>
                  <Badge className="rounded-full bg-[#f2f4f6] px-3 py-1 text-[#4e5968] shadow-none">
                    {windowStats.label}
                  </Badge>
                </div>
                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div>
                    <p className="text-[#8b95a1]">Net issuance</p>
                    <p className="font-medium text-[#191f28]">
                      {formatSignedCompactCurrency(windowStats.netIssuance)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#8b95a1]">Supply growth</p>
                    <p className="font-medium text-[#191f28]">
                      {formatSignedCompactPercent(windowStats.supplyGrowthPct)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#8b95a1]">Trading activity</p>
                    <p className="font-medium text-[#191f28]">
                      {formatCurrencyCompact(windowStats.totalVolume)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#8b95a1]">Activity growth</p>
                    <p className="font-medium text-[#191f28]">
                      {formatSignedCompactPercent(windowStats.volumeGrowthPct)}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}

function ComparisonRow({
  label,
  usdcValue,
  usdtValue,
  leaderKey,
  note,
}: {
  label: string;
  usdcValue: string;
  usdtValue: string;
  leaderKey: PairCoinKey;
  note?: string;
}) {
  return (
    <div className="grid gap-3 rounded-[20px] border border-[#eef2f6] bg-[#fbfdff] px-4 py-3 md:grid-cols-[1.25fr_1fr_1fr] md:items-center">
      <div>
        <p className="text-sm font-medium text-[#191f28]">{label}</p>
        {note ? <p className="text-xs text-[#8b95a1]">{note}</p> : null}
      </div>
      <div
        className={cn(
          "rounded-2xl px-3 py-2 text-sm font-medium text-[#191f28]",
          leaderKey === "usdc" && "bg-[#eef6ff]"
        )}
      >
        {usdcValue}
      </div>
      <div
        className={cn(
          "rounded-2xl px-3 py-2 text-sm font-medium text-[#191f28]",
          leaderKey === "usdt" && "bg-[rgba(3,178,108,0.1)]"
        )}
      >
        {usdtValue}
      </div>
    </div>
  );
}

function WindowBattleCard({
  title,
  coins,
  windowKey,
}: {
  title: string;
  coins: CoinPairRecord;
  windowKey: WindowKey;
}) {
  const usdcWindow = coins.usdc.windows[windowKey];
  const usdtWindow = coins.usdt.windows[windowKey];
  const issuanceLeaderKey = getLeadingKey(
    usdcWindow.netIssuance,
    usdtWindow.netIssuance
  );
  const activityGrowthLeaderKey = getLeadingKey(
    usdcWindow.volumeGrowthPct,
    usdtWindow.volumeGrowthPct
  );

  return (
    <Card className="border-white/80 bg-white/92 shadow-[0_24px_58px_-42px_rgba(25,31,40,0.28)]">
      <CardContent className="space-y-5 p-5">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-xl font-semibold tracking-tight text-[#191f28]">
              {title}
            </h3>
            <Badge className="rounded-full bg-[#f2f4f6] px-3 py-1 text-[#4e5968] shadow-none">
              {usdcWindow.label}
            </Badge>
          </div>
          <p className="text-sm leading-6 text-[#4e5968]">
            Compare net new supply, supply growth, and trading-activity growth in the same window.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[24px] border border-[#dbeaff] bg-[#f7fbff] p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-[#8b95a1]">
              Issuance leader
            </p>
            <p className="mt-2 text-xl font-semibold text-[#191f28]">
              {coins[issuanceLeaderKey].symbol.toUpperCase()}
            </p>
            <p className="mt-1 text-sm text-[#4e5968]">
              {formatSignedCompactCurrency(
                coins[issuanceLeaderKey].windows[windowKey].netIssuance
              )} net new supply
            </p>
          </div>
          <div className="rounded-[24px] border border-[rgba(3,178,108,0.18)] bg-[#f5fcf8] p-4">
            <p className="text-xs uppercase tracking-[0.16em] text-[#8b95a1]">
              Activity growth leader
            </p>
            <p className="mt-2 text-xl font-semibold text-[#191f28]">
              {coins[activityGrowthLeaderKey].symbol.toUpperCase()}
            </p>
            <p className="mt-1 text-sm text-[#4e5968]">
              {formatSignedCompactPercent(
                coins[activityGrowthLeaderKey].windows[windowKey].volumeGrowthPct
              )} vs the previous {usdcWindow.label}
            </p>
          </div>
        </div>

        <div className="grid gap-3">
          <div className="grid grid-cols-[1.25fr_1fr_1fr] gap-3 px-1 text-xs font-medium uppercase tracking-[0.12em] text-[#8b95a1]">
            <div>Metric</div>
            <div>USDC</div>
            <div>USDT</div>
          </div>
          <ComparisonRow
            label="Net new supply"
            usdcValue={formatSignedCompactCurrency(usdcWindow.netIssuance)}
            usdtValue={formatSignedCompactCurrency(usdtWindow.netIssuance)}
            leaderKey={issuanceLeaderKey}
            note="Higher means more fresh supply was issued in the window."
          />
          <ComparisonRow
            label="Supply growth"
            usdcValue={formatSignedCompactPercent(usdcWindow.supplyGrowthPct)}
            usdtValue={formatSignedCompactPercent(usdtWindow.supplyGrowthPct)}
            leaderKey={getLeadingKey(
              usdcWindow.supplyGrowthPct,
              usdtWindow.supplyGrowthPct
            )}
          />
          <ComparisonRow
            label="Trading activity"
            usdcValue={formatCurrencyCompact(usdcWindow.totalVolume)}
            usdtValue={formatCurrencyCompact(usdtWindow.totalVolume)}
            leaderKey={getLeadingKey(usdcWindow.totalVolume, usdtWindow.totalVolume)}
            note="Uses CoinGecko 24h trading volume as the public-data transaction proxy."
          />
          <ComparisonRow
            label="Activity growth"
            usdcValue={formatSignedCompactPercent(usdcWindow.volumeGrowthPct)}
            usdtValue={formatSignedCompactPercent(usdtWindow.volumeGrowthPct)}
            leaderKey={activityGrowthLeaderKey}
          />
          <ComparisonRow
            label="Avg daily activity"
            usdcValue={formatCurrencyCompact(usdcWindow.averageDailyVolume)}
            usdtValue={formatCurrencyCompact(usdtWindow.averageDailyVolume)}
            leaderKey={getLeadingKey(
              usdcWindow.averageDailyVolume,
              usdtWindow.averageDailyVolume
            )}
          />
          <ComparisonRow
            label="Issuance change vs previous window"
            usdcValue={formatSignedCompactCurrency(
              usdcWindow.issuanceDeltaVsPrevious
            )}
            usdtValue={formatSignedCompactCurrency(
              usdtWindow.issuanceDeltaVsPrevious
            )}
            leaderKey={getLeadingKey(
              usdcWindow.issuanceDeltaVsPrevious,
              usdtWindow.issuanceDeltaVsPrevious
            )}
          />
        </div>
      </CardContent>
    </Card>
  );
}

export function DashboardView({ snapshot, renderedAt }: DashboardViewProps) {
  const [highlightedCoinKey, setHighlightedCoinKey] =
    React.useState<PairCoinKey | null>(null);
  const router = useRouter();
  const [isRefreshing, startRefresh] = React.useTransition();

  const handleRefresh = React.useCallback(() => {
    startRefresh(async () => {
      // Expire the cached CoinGecko/DefiLlama fetches, then re-render the
      // server component so the homepage pulls fresh live data now.
      await refreshDashboard();
      router.refresh();
    });
  }, [router]);

  const isStale =
    new Date(renderedAt).getTime() - new Date(snapshot.generatedAt).getTime() >
    STALE_THRESHOLD_HOURS * 60 * 60 * 1000;
  const showFallbackState = isStale || snapshot.sourceStatus !== "live";

  const coins = React.useMemo<CoinPairRecord>(() => {
    const usdc = snapshot.comparedCoins.find((coin) => coin.key === "usdc");
    const usdt = snapshot.comparedCoins.find((coin) => coin.key === "usdt");

    if (!usdc || !usdt) {
      throw new Error("Snapshot is missing either USDC or USDT.");
    }

    return { usdc, usdt };
  }, [snapshot.comparedCoins]);

  const usdc90 = coins.usdc.windows["90d"];
  const usdt90 = coins.usdt.windows["90d"];
  const usdc1y = coins.usdc.windows["1y"];
  const usdt1y = coins.usdt.windows["1y"];
  const issuanceLeader90 = getLeadingKey(usdc90.netIssuance, usdt90.netIssuance);
  const activityLeader90 = getLeadingKey(
    usdc90.volumeGrowthPct,
    usdt90.volumeGrowthPct
  );
  const scaleLeader = getLeadingKey(coins.usdc.volume24h, coins.usdt.volume24h);

  const signalCards = [
    {
      title: "90D issuance leader",
      value: coins[issuanceLeader90].symbol.toUpperCase(),
      description: `${coins.usdc.symbol.toUpperCase()} ${formatSignedCompactCurrency(
        usdc90.netIssuance
      )} vs ${coins.usdt.symbol.toUpperCase()} ${formatSignedCompactCurrency(
        usdt90.netIssuance
      )} in net new supply over the last 90 days.`,
      tone: issuanceLeader90 === "usdc" ? "blue" : "green",
    },
    {
      title: "90D activity growth leader",
      value: coins[activityLeader90].symbol.toUpperCase(),
      description: `${coins.usdc.symbol.toUpperCase()} ${formatSignedCompactPercent(
        usdc90.volumeGrowthPct
      )} vs ${coins.usdt.symbol.toUpperCase()} ${formatSignedCompactPercent(
        usdt90.volumeGrowthPct
      )} versus the previous 90-day window.`,
      tone: activityLeader90 === "usdc" ? "blue" : "green",
    },
    {
      title: "1Y supply expansion",
      value:
        getLeadingKey(usdc1y.netIssuance, usdt1y.netIssuance) === "usdc"
          ? "USDC faster"
          : "USDT larger",
      description: `${coins.usdc.symbol.toUpperCase()} ${formatSignedCompactCurrency(
        usdc1y.netIssuance
      )} vs ${coins.usdt.symbol.toUpperCase()} ${formatSignedCompactCurrency(
        usdt1y.netIssuance
      )} over the last year.`,
      tone:
        getLeadingKey(usdc1y.netIssuance, usdt1y.netIssuance) === "usdc"
          ? "blue"
          : "green",
    },
  ] as const;

  return (
    <div className="min-h-screen bg-[linear-gradient(180deg,#f7fafe_0%,#f4f7fb_42%,#eef3f8_100%)]">
      <main className="mx-auto flex w-full max-w-[1380px] flex-col gap-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <section className="overflow-hidden rounded-[32px] border border-white/80 bg-[linear-gradient(135deg,rgba(255,255,255,0.97)_0%,rgba(245,250,255,0.98)_68%,rgba(232,243,255,0.96)_100%)] shadow-[0_32px_80px_-48px_rgba(49,130,246,0.32)]">
          <div className="relative px-6 py-8 sm:px-8 lg:px-10 lg:py-10">
            <div className="absolute inset-y-0 right-0 hidden w-[42%] bg-[radial-gradient(circle_at_top_right,rgba(49,130,246,0.22),transparent_60%)] lg:block" />
            <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-3xl space-y-4">
                <Badge className="rounded-full bg-[#e8f3ff] px-4 py-1.5 text-[#1b64da] shadow-none">
                  USDC vs USDT dashboard
                </Badge>
                <div className="space-y-3">
                  <h1 className="max-w-3xl text-3xl font-semibold tracking-tight text-[#191f28] sm:text-4xl lg:text-[3.3rem] lg:leading-[1.05]">
                    Is USDC actually closing the gap with USDT?
                  </h1>
                  <p className="max-w-2xl text-base leading-7 text-[#4e5968] sm:text-lg">
                    {snapshot.insight}
                  </p>
                </div>
              </div>
              <div className="grid gap-2 rounded-[28px] border border-white/80 bg-white/80 px-5 py-4 shadow-[0_22px_55px_-42px_rgba(25,31,40,0.32)]">
                <div className="flex items-center gap-2 text-sm text-[#4e5968]">
                  <RefreshCw className="h-4 w-4 text-[#3182f6]" />
                  <span>{formatAgoHours(snapshot.generatedAt)}</span>
                </div>
                <p className="text-sm text-[#6b7684]">
                  Last completed daily snapshot: {formatLongDate(snapshot.lastCompletedDate)}
                </p>
                <p className="text-sm text-[#8b95a1]">
                  {formatTimestamp(snapshot.generatedAt)}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  aria-busy={isRefreshing}
                  className="mt-1 w-fit"
                >
                  <RefreshCw
                    className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")}
                  />
                  {isRefreshing ? "Refreshing…" : "Refresh data"}
                </Button>
                {showFallbackState ? (
                  <Badge className="mt-1 w-fit rounded-full bg-[rgba(254,152,0,0.14)] px-3 py-1 text-[#f57800] shadow-none">
                    Data may be stale
                  </Badge>
                ) : null}
                {snapshot.statusMessage ? (
                  <p className="max-w-[340px] text-sm leading-6 text-[#8b95a1]">
                    {snapshot.statusMessage}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            label="Combined Market Cap"
            value={formatCurrencyCompact(snapshot.pairMarketCap)}
            context="The current USDC + USDT size gap at a glance."
            icon={Coins}
          />
          <MetricCard
            label="USDC Share of Pair"
            value={formatPercentPlain(snapshot.usdcShareOfPair)}
            context="How much of the two-coin market cap belongs to USDC."
            icon={ArrowRightLeft}
          />
          <MetricCard
            label="Pair Trading Activity"
            value={formatCurrencyCompact(snapshot.pairTradingVolume24h)}
            context="Current 24h trading activity using the public proxy metric."
            icon={RefreshCw}
          />
          <MetricCard
            label="Current Scale Leader"
            value={coins[scaleLeader].symbol.toUpperCase()}
            context={`${coins[scaleLeader].symbol.toUpperCase()} still has the larger 24h trading footprint.`}
            icon={TrendingUp}
          />
        </section>

        <section className="grid gap-4 lg:grid-cols-3">
          {signalCards.map((card) => (
            <SignalCard
              key={card.title}
              title={card.title}
              value={card.value}
              description={card.description}
              tone={card.tone}
            />
          ))}
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <CoinSummaryCard
            coin={coins.usdc}
            highlightedCoinKey={highlightedCoinKey}
            setHighlightedCoinKey={setHighlightedCoinKey}
          />
          <CoinSummaryCard
            coin={coins.usdt}
            highlightedCoinKey={highlightedCoinKey}
            setHighlightedCoinKey={setHighlightedCoinKey}
          />
        </section>

        <section className="grid gap-4 xl:grid-cols-2">
          <WindowBattleCard title="90D scoreboard" coins={coins} windowKey="90d" />
          <WindowBattleCard title="1Y scoreboard" coins={coins} windowKey="1y" />
        </section>

        <section className="rounded-[28px] border border-white/80 bg-white/86 p-5 shadow-[0_24px_54px_-42px_rgba(25,31,40,0.22)]">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[#191f28]">
                <ShieldAlert className="h-5 w-5 text-[#3182f6]" />
                <h2 className="text-lg font-semibold tracking-tight">
                  Methodology and honesty check
                </h2>
              </div>
              <p className="max-w-3xl text-sm leading-7 text-[#4e5968]">
                {snapshot.methodologyNote}
              </p>
            </div>
            <Badge className="rounded-full bg-[#f2f4f6] px-4 py-1.5 text-[#4e5968] shadow-none">
              Public data only
            </Badge>
          </div>
        </section>
      </main>
    </div>
  );
}
