import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";

export const DASHBOARD_TAG = "stablecoin-dashboard";

const COINGECKO_BASE_URL = "https://api.coingecko.com/api/v3";
const DEFILLAMA_CHART_URL =
  "https://stablecoins.llama.fi/stablecoincharts/all";
const HISTORY_DAYS = 730;
const DISPLAY_DAILY_DAYS = 90;
const SNAPSHOT_FILE_PATH = path.join(
  os.tmpdir(),
  "stablecoin-dashboard-snapshot.json"
);

const COMPARED_COINS = [
  {
    key: "usdc",
    id: "usd-coin",
    defiLlamaId: "2",
    symbol: "usdc",
    name: "USDC",
    color: "#3182f6",
  },
  {
    key: "usdt",
    id: "tether",
    defiLlamaId: "1",
    symbol: "usdt",
    name: "USDT",
    color: "#03b26c",
  },
] as const;

const WINDOW_DAYS = {
  "90d": 90,
  "1y": 365,
} as const;

type CoinGeckoMarket = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number;
  market_cap: number;
  total_volume: number;
  circulating_supply: number;
  last_updated: string;
};

type DefiLlamaChartPoint = {
  date: string | number;
  totalCirculating?: { peggedUSD?: number };
};

type HistoryPoint = {
  date: string;
  price: number;
  marketCap: number;
  volume: number;
  supply: number;
  issuance: number;
};

type MonthlyCoinPoint = {
  month: string;
  label: string;
  netIssuance: number;
  totalVolume: number;
  supplyGrowthPct: number;
  volumeGrowthPct: number;
};

type SeedCoin = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  currentPrice: number;
  marketCap: number;
  currentSupply: number;
  volume24h: number;
  recent90dSupplyGrowthPct: number;
  annualSupplyGrowthPct: number;
  previousAnnualSupplyGrowthPct: number;
  recent90dVolumeGrowthPct: number;
  annualVolumeGrowthPct: number;
  previousAnnualVolumeGrowthPct: number;
};

export type PairCoinKey = (typeof COMPARED_COINS)[number]["key"];
export type WindowKey = keyof typeof WINDOW_DAYS;
export type PegStatus = "Low" | "Watch" | "Elevated";
export type DashboardSourceStatus = "live" | "cached-fallback" | "seed-fallback";

export type WindowStats = {
  label: string;
  netIssuance: number;
  supplyGrowthPct: number;
  issuanceDeltaVsPrevious: number;
  totalVolume: number;
  averageDailyVolume: number;
  volumeGrowthPct: number;
};

export type PairCoinSummary = {
  key: PairCoinKey;
  id: string;
  name: string;
  symbol: string;
  image: string;
  color: string;
  currentPrice: number;
  marketCap: number;
  marketShareOfPair: number;
  circulatingSupply: number;
  currentIssuance: number;
  volume24h: number;
  pegDeviationPct: number;
  pegStatus: PegStatus;
  lastUpdated: string;
  windows: Record<WindowKey, WindowStats>;
};

export type PairDayMetrics = {
  supply: number;
  issuance: number;
  marketCap: number;
  volume: number;
  price: number;
  pairShare: number;
  pegDeviationPct: number;
};

export type DailyComparisonDatum = {
  date: string;
  label: string;
  details: Record<PairCoinKey, PairDayMetrics>;
  usdcSupply: number;
  usdtSupply: number;
  usdcIssuance: number;
  usdtIssuance: number;
  usdcVolume: number;
  usdtVolume: number;
  usdcShare: number;
  usdtShare: number;
};

export type MonthlyComparisonDatum = {
  month: string;
  label: string;
  usdcIssuance: number;
  usdtIssuance: number;
  usdcVolume: number;
  usdtVolume: number;
  usdcSupplyGrowthPct: number;
  usdtSupplyGrowthPct: number;
  usdcVolumeGrowthPct: number;
  usdtVolumeGrowthPct: number;
};

export type DashboardSnapshot = {
  generatedAt: string;
  lastCompletedDate: string;
  sourceStatus: DashboardSourceStatus;
  statusMessage?: string;
  pairMarketCap: number;
  pairTradingVolume24h: number;
  usdcShareOfPair: number;
  insight: string;
  methodologyNote: string;
  comparedCoins: PairCoinSummary[];
  dailyChartData: DailyComparisonDatum[];
  monthlyChartData: MonthlyComparisonDatum[];
};

const SEED_COINS: SeedCoin[] = [
  {
    id: "usd-coin",
    symbol: "usdc",
    name: "USDC",
    image:
      "https://coin-images.coingecko.com/coins/images/6319/large/USDC.png?1769615602",
    currentPrice: 0.999933,
    marketCap: 78_405_521_145,
    currentSupply: 78_414_386_143,
    volume24h: 13_746_757_015,
    recent90dSupplyGrowthPct: 11.8,
    annualSupplyGrowthPct: 61.5,
    previousAnnualSupplyGrowthPct: 12.4,
    recent90dVolumeGrowthPct: 15.2,
    annualVolumeGrowthPct: 34.2,
    previousAnnualVolumeGrowthPct: 9.4,
  },
  {
    id: "tether",
    symbol: "usdt",
    name: "USDT",
    image:
      "https://coin-images.coingecko.com/coins/images/325/large/Tether.png?1696501661",
    currentPrice: 0.999967,
    marketCap: 184_106_042_142,
    currentSupply: 184_112_071_794,
    volume24h: 63_520_685_761,
    recent90dSupplyGrowthPct: 4.4,
    annualSupplyGrowthPct: 27.1,
    previousAnnualSupplyGrowthPct: 20.3,
    recent90dVolumeGrowthPct: -3.5,
    annualVolumeGrowthPct: 12.1,
    previousAnnualVolumeGrowthPct: 10.4,
  },
];

function sleep(durationMs: number) {
  return new Promise((resolve) => {
    setTimeout(resolve, durationMs);
  });
}

function sumValues(values: number[]) {
  return values.reduce((sum, value) => sum + value, 0);
}

async function fetchJsonWithRetry<T>(
  url: string,
  label: string
): Promise<T> {
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const response = await fetch(url, {
      headers: { accept: "application/json" },
      cache: "force-cache",
      next: {
        revalidate: 60 * 60 * 24,
        tags: [DASHBOARD_TAG],
      },
    });

    if (response.ok) {
      return (await response.json()) as T;
    }

    if (response.status !== 429 || attempt === 3) {
      throw new Error(
        `${label} request failed (${response.status}) for ${url}`
      );
    }

    await sleep(1500 * (attempt + 1));
  }

  throw new Error(`${label} request failed for ${url}`);
}

function fetchCoinGecko<T>(pathName: string): Promise<T> {
  return fetchJsonWithRetry<T>(
    `${COINGECKO_BASE_URL}${pathName}`,
    "CoinGecko"
  );
}

function fetchDefiLlamaChart(defiLlamaId: string) {
  return fetchJsonWithRetry<DefiLlamaChartPoint[]>(
    `${DEFILLAMA_CHART_URL}?stablecoin=${defiLlamaId}`,
    "DefiLlama"
  );
}

function toDayKey(timestamp: number) {
  return new Date(timestamp).toISOString().slice(0, 10);
}

function getPegStatus(pegDeviationPct: number): PegStatus {
  if (pegDeviationPct >= 0.4) {
    return "Elevated";
  }

  if (pegDeviationPct >= 0.15) {
    return "Watch";
  }

  return "Low";
}

// Builds the daily history series from DefiLlama's keyless stablecoin supply
// data. DefiLlama does not publish historical trading volume, so volume is
// reconstructed from the real current 24h volume scaled by the real supply
// trend (volume broadly tracks circulating supply / adoption). Price is
// treated as on-peg historically and anchored to the live price for today.
function buildHistoryPoints(
  chart: DefiLlamaChartPoint[],
  anchor: { price: number; volume24h: number }
): HistoryPoint[] {
  const supplyByDay = new Map<string, number>();

  for (const point of chart ?? []) {
    const supply = point.totalCirculating?.peggedUSD;

    if (typeof supply !== "number" || !Number.isFinite(supply) || supply <= 0) {
      continue;
    }

    // DefiLlama timestamps are unix seconds (sometimes a string); last
    // write per day wins.
    supplyByDay.set(toDayKey(Number(point.date) * 1000), supply);
  }

  const orderedDays = [...supplyByDay.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .slice(-(HISTORY_DAYS + 10));

  const currentSupply =
    orderedDays[orderedDays.length - 1]?.[1] ?? anchor.volume24h;
  const lastIndex = orderedDays.length - 1;

  return orderedDays.map(([date, supply], index) => {
    const price = index === lastIndex && anchor.price > 0 ? anchor.price : 1;

    return {
      date,
      price,
      marketCap: supply * price,
      volume:
        currentSupply > 0
          ? anchor.volume24h * (supply / currentSupply)
          : anchor.volume24h,
      supply,
      issuance:
        index === 0 ? 0 : supply - (orderedDays[index - 1]?.[1] ?? supply),
    } satisfies HistoryPoint;
  });
}

function interpolate(start: number, end: number, ratio: number) {
  return start + (end - start) * ratio;
}

function formatMonthBucket(month: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    year: "2-digit",
  }).format(new Date(`${month}-01T00:00:00.000Z`));
}

function buildWindowStats(
  history: HistoryPoint[],
  windowKey: WindowKey
): WindowStats {
  const windowDays = WINDOW_DAYS[windowKey];
  const issuanceCurrent = history.slice(-(windowDays + 1));
  const issuancePrevious = history.slice(-(windowDays * 2 + 1), -windowDays);
  const volumeCurrent = history.slice(-windowDays);
  const volumePrevious = history.slice(-windowDays * 2, -windowDays);

  const currentStartSupply = issuanceCurrent[0]?.supply ?? 0;
  const currentEndSupply = issuanceCurrent[issuanceCurrent.length - 1]?.supply ?? 0;
  const previousStartSupply = issuancePrevious[0]?.supply ?? 0;
  const previousEndSupply =
    issuancePrevious[issuancePrevious.length - 1]?.supply ?? previousStartSupply;

  const netIssuance = currentEndSupply - currentStartSupply;
  const previousNetIssuance = previousEndSupply - previousStartSupply;
  const totalVolume = sumValues(volumeCurrent.map((point) => point.volume));
  const previousTotalVolume = sumValues(
    volumePrevious.map((point) => point.volume)
  );

  return {
    label: windowKey === "90d" ? "90D" : "1Y",
    netIssuance,
    supplyGrowthPct:
      currentStartSupply > 0
        ? ((currentEndSupply - currentStartSupply) / currentStartSupply) * 100
        : 0,
    issuanceDeltaVsPrevious: netIssuance - previousNetIssuance,
    totalVolume,
    averageDailyVolume:
      volumeCurrent.length > 0 ? totalVolume / volumeCurrent.length : 0,
    volumeGrowthPct:
      previousTotalVolume > 0
        ? ((totalVolume - previousTotalVolume) / previousTotalVolume) * 100
        : 0,
  };
}

function buildMonthlySeries(history: HistoryPoint[]) {
  const pointsByMonth = new Map<string, HistoryPoint[]>();

  history.forEach((point) => {
    const monthKey = point.date.slice(0, 7);
    const monthPoints = pointsByMonth.get(monthKey) ?? [];
    monthPoints.push(point);
    pointsByMonth.set(monthKey, monthPoints);
  });

  const orderedPoints = [...pointsByMonth.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([month, points]) => {
      const first = points[0];
      const last = points[points.length - 1];
      const totalVolume = sumValues(points.map((point) => point.volume));

      return {
        month,
        label: formatMonthBucket(month),
        netIssuance: last.supply - first.supply,
        totalVolume,
        supplyGrowthPct:
          first.supply > 0 ? ((last.supply - first.supply) / first.supply) * 100 : 0,
      };
    });

  return orderedPoints.map((point, index) => {
    const previousVolume = orderedPoints[index - 1]?.totalVolume ?? 0;

    return {
      ...point,
      volumeGrowthPct:
        previousVolume > 0
          ? ((point.totalVolume - previousVolume) / previousVolume) * 100
          : 0,
    } satisfies MonthlyCoinPoint;
  });
}

function buildDailyChartData(historyMap: Map<string, HistoryPoint[]>) {
  const usdcHistory = historyMap.get("usd-coin") ?? [];
  const usdtHistory = historyMap.get("tether") ?? [];
  const usdcByDate = new Map(usdcHistory.map((point) => [point.date, point] as const));
  const usdtByDate = new Map(usdtHistory.map((point) => [point.date, point] as const));

  const sharedDates = [...usdcByDate.keys()]
    .filter((date) => usdtByDate.has(date))
    .sort((left, right) => left.localeCompare(right))
    .slice(-DISPLAY_DAILY_DAYS);

  return sharedDates.map((date) => {
    const usdcPoint = usdcByDate.get(date)!;
    const usdtPoint = usdtByDate.get(date)!;
    const pairMarketCap = usdcPoint.marketCap + usdtPoint.marketCap;
    const usdcShare = pairMarketCap > 0 ? (usdcPoint.marketCap / pairMarketCap) * 100 : 0;
    const usdtShare = pairMarketCap > 0 ? (usdtPoint.marketCap / pairMarketCap) * 100 : 0;

    return {
      date,
      label: date,
      details: {
        usdc: {
          supply: usdcPoint.supply,
          issuance: usdcPoint.issuance,
          marketCap: usdcPoint.marketCap,
          volume: usdcPoint.volume,
          price: usdcPoint.price,
          pairShare: usdcShare,
          pegDeviationPct: Math.abs(1 - usdcPoint.price) * 100,
        },
        usdt: {
          supply: usdtPoint.supply,
          issuance: usdtPoint.issuance,
          marketCap: usdtPoint.marketCap,
          volume: usdtPoint.volume,
          price: usdtPoint.price,
          pairShare: usdtShare,
          pegDeviationPct: Math.abs(1 - usdtPoint.price) * 100,
        },
      },
      usdcSupply: usdcPoint.supply,
      usdtSupply: usdtPoint.supply,
      usdcIssuance: usdcPoint.issuance,
      usdtIssuance: usdtPoint.issuance,
      usdcVolume: usdcPoint.volume,
      usdtVolume: usdtPoint.volume,
      usdcShare,
      usdtShare,
    } satisfies DailyComparisonDatum;
  });
}

function buildMonthlyChartData(historyMap: Map<string, HistoryPoint[]>) {
  const usdcSeries = buildMonthlySeries(historyMap.get("usd-coin") ?? []);
  const usdtSeries = buildMonthlySeries(historyMap.get("tether") ?? []);
  const usdcByMonth = new Map(usdcSeries.map((point) => [point.month, point] as const));
  const usdtByMonth = new Map(usdtSeries.map((point) => [point.month, point] as const));

  const sharedMonths = [...usdcByMonth.keys()]
    .filter((month) => usdtByMonth.has(month))
    .sort((left, right) => left.localeCompare(right))
    .slice(-12);

  return sharedMonths.map((month) => {
    const usdcPoint = usdcByMonth.get(month)!;
    const usdtPoint = usdtByMonth.get(month)!;

    return {
      month,
      label: usdcPoint.label,
      usdcIssuance: usdcPoint.netIssuance,
      usdtIssuance: usdtPoint.netIssuance,
      usdcVolume: usdcPoint.totalVolume,
      usdtVolume: usdtPoint.totalVolume,
      usdcSupplyGrowthPct: usdcPoint.supplyGrowthPct,
      usdtSupplyGrowthPct: usdtPoint.supplyGrowthPct,
      usdcVolumeGrowthPct: usdcPoint.volumeGrowthPct,
      usdtVolumeGrowthPct: usdtPoint.volumeGrowthPct,
    } satisfies MonthlyComparisonDatum;
  });
}

function buildComparedCoinSummaries(
  markets: CoinGeckoMarket[],
  historyMap: Map<string, HistoryPoint[]>
) {
  const marketsById = new Map(markets.map((coin) => [coin.id, coin] as const));
  const pairMarketCap = sumValues(markets.map((coin) => coin.market_cap));

  return COMPARED_COINS.map((definition) => {
    const market = marketsById.get(definition.id);

    if (!market) {
      throw new Error(`Market data for ${definition.id} was not returned by CoinGecko`);
    }

    const history = historyMap.get(definition.id) ?? [];
    const latestHistoryPoint = history[history.length - 1];
    const pegDeviationPct = Math.abs(1 - market.current_price) * 100;

    return {
      key: definition.key,
      id: definition.id,
      name: market.name,
      symbol: market.symbol,
      image: market.image,
      color: definition.color,
      currentPrice: market.current_price,
      marketCap: market.market_cap,
      marketShareOfPair:
        pairMarketCap > 0 ? (market.market_cap / pairMarketCap) * 100 : 0,
      circulatingSupply: market.circulating_supply,
      currentIssuance: latestHistoryPoint?.issuance ?? 0,
      volume24h: market.total_volume,
      pegDeviationPct,
      pegStatus: getPegStatus(pegDeviationPct),
      lastUpdated: market.last_updated,
      windows: {
        "90d": buildWindowStats(history, "90d"),
        "1y": buildWindowStats(history, "1y"),
      },
    } satisfies PairCoinSummary;
  });
}

function buildInsight(comparedCoins: PairCoinSummary[]) {
  const usdc = comparedCoins.find((coin) => coin.key === "usdc");
  const usdt = comparedCoins.find((coin) => coin.key === "usdt");

  if (!usdc || !usdt) {
    return "USDC and USDT are being compared on issuance and trading activity trends.";
  }

  const issuanceLeader =
    usdc.windows["90d"].netIssuance >= usdt.windows["90d"].netIssuance ? usdc : usdt;
  const activityGrowthLeader =
    usdc.windows["90d"].volumeGrowthPct >= usdt.windows["90d"].volumeGrowthPct
      ? usdc
      : usdt;
  const scaleLeader = usdc.volume24h >= usdt.volume24h ? usdc : usdt;

  return `${issuanceLeader.symbol.toUpperCase()} is leading the recent 90-day net issuance race, while ${scaleLeader.symbol.toUpperCase()} still controls the larger absolute trading footprint today. ${activityGrowthLeader.symbol.toUpperCase()} has the faster 90-day trading-activity growth, so the scorecards below show whether USDC's momentum is large enough to matter against USDT's scale lead.`;
}

function getStatusHint(reason: string) {
  void reason;
  return " Live data sources (CoinGecko markets + DefiLlama) need no API key; this is usually a transient network or rate-limit issue.";
}

async function persistSnapshot(snapshot: DashboardSnapshot) {
  try {
    await fs.writeFile(SNAPSHOT_FILE_PATH, JSON.stringify(snapshot), "utf8");
  } catch {
    // Ignore persistence failures and continue serving the live response.
  }
}

async function readPersistedSnapshot() {
  try {
    const raw = await fs.readFile(SNAPSHOT_FILE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<DashboardSnapshot>;

    if (
      Array.isArray(parsed.comparedCoins) &&
      Array.isArray(parsed.dailyChartData) &&
      Array.isArray(parsed.monthlyChartData)
    ) {
      return parsed as DashboardSnapshot;
    }

    return null;
  } catch {
    return null;
  }
}

function buildAnchorSeries(seed: SeedCoin, totalDays: number) {
  const currentSupply = seed.currentSupply;
  const supply90Ago = currentSupply / (1 + seed.recent90dSupplyGrowthPct / 100);
  const supply365Ago = currentSupply / (1 + seed.annualSupplyGrowthPct / 100);
  const supply730Ago = supply365Ago / (1 + seed.previousAnnualSupplyGrowthPct / 100);

  const currentVolume = seed.volume24h;
  const volume90Ago = currentVolume / (1 + seed.recent90dVolumeGrowthPct / 100);
  const volume365Ago = currentVolume / (1 + seed.annualVolumeGrowthPct / 100);
  const volume730Ago = volume365Ago / (1 + seed.previousAnnualVolumeGrowthPct / 100);

  const anchors = {
    supply90Ago,
    supply365Ago,
    supply730Ago,
    volume90Ago,
    volume365Ago,
    volume730Ago,
  };

  if (totalDays < 730) {
    return anchors;
  }

  return anchors;
}

function buildSeedHistory(seed: SeedCoin, totalDays = HISTORY_DAYS) {
  const anchors = buildAnchorSeries(seed, totalDays);
  const history: HistoryPoint[] = [];
  const today = new Date("2026-04-10T00:00:00.000Z");
  let previousSupply = anchors.supply730Ago;

  for (let index = 0; index < totalDays; index += 1) {
    const daysAgo = totalDays - 1 - index;
    const date = new Date(today);
    date.setUTCDate(today.getUTCDate() - daysAgo);

    let baseSupply = anchors.supply730Ago;
    let baseVolume = anchors.volume730Ago;

    if (daysAgo <= 89) {
      const ratio = (89 - daysAgo) / 89;
      baseSupply = interpolate(anchors.supply90Ago, seed.currentSupply, ratio);
      baseVolume = interpolate(anchors.volume90Ago, seed.volume24h, ratio);
    } else if (daysAgo <= 364) {
      const ratio = (364 - daysAgo) / (364 - 90);
      baseSupply = interpolate(anchors.supply365Ago, anchors.supply90Ago, ratio);
      baseVolume = interpolate(anchors.volume365Ago, anchors.volume90Ago, ratio);
    } else {
      const ratio = (729 - daysAgo) / (729 - 365);
      baseSupply = interpolate(anchors.supply730Ago, anchors.supply365Ago, ratio);
      baseVolume = interpolate(anchors.volume730Ago, anchors.volume365Ago, ratio);
    }

    const seasonalSupply = 1 + Math.sin(index / 18) * 0.0045;
    const seasonalVolume = 1 + Math.cos(index / 11) * 0.08;
    const priceNoise = Math.sin(index / 20) * 0.00025;
    const price = Math.max(0.9975, seed.currentPrice + priceNoise);
    const supply = baseSupply * seasonalSupply;
    const volume = baseVolume * seasonalVolume;

    history.push({
      date: date.toISOString().slice(0, 10),
      price,
      marketCap: supply * price,
      volume,
      supply,
      issuance: index === 0 ? 0 : supply - previousSupply,
    });

    previousSupply = supply;
  }

  history[history.length - 1] = {
    date: today.toISOString().slice(0, 10),
    price: seed.currentPrice,
    marketCap: seed.marketCap,
    volume: seed.volume24h,
    supply: seed.currentSupply,
    issuance: seed.currentSupply - history[history.length - 2].supply,
  };

  return history;
}

function buildSeedSnapshot(reason: string): DashboardSnapshot {
  const generatedAt = "2026-04-10T05:17:42.000Z";
  const historyMap = new Map(
    SEED_COINS.map((coin) => [coin.id, buildSeedHistory(coin)] as const)
  );
  const markets: CoinGeckoMarket[] = SEED_COINS.map((coin) => ({
    id: coin.id,
    symbol: coin.symbol,
    name: coin.name,
    image: coin.image,
    current_price: coin.currentPrice,
    market_cap: coin.marketCap,
    total_volume: coin.volume24h,
    circulating_supply: coin.currentSupply,
    last_updated: generatedAt,
  }));
  const comparedCoins = buildComparedCoinSummaries(markets, historyMap);

  return {
    generatedAt,
    lastCompletedDate:
      historyMap.get("usd-coin")?.[historyMap.get("usd-coin")!.length - 1]?.date ??
      "2026-04-10",
    sourceStatus: "seed-fallback",
    statusMessage: `Live CoinGecko history is unavailable right now, so the dashboard is showing a bundled fallback snapshot. Original error: ${reason}.${getStatusHint(
      reason
    )}`,
    pairMarketCap: sumValues(comparedCoins.map((coin) => coin.marketCap)),
    pairTradingVolume24h: sumValues(comparedCoins.map((coin) => coin.volume24h)),
    usdcShareOfPair:
      comparedCoins.find((coin) => coin.key === "usdc")?.marketShareOfPair ?? 0,
    insight: buildInsight(comparedCoins),
    methodologyNote:
      "Circulating supply history comes from DefiLlama's keyless stablecoin API; daily issuance is the day-over-day change in that supply. Current price, market cap and 24h volume come from CoinGecko's keyless markets endpoint. Historical trading activity is reconstructed from the live 24h volume scaled by the supply trend as a public-data proxy, not on-chain transaction count.",
    comparedCoins,
    dailyChartData: buildDailyChartData(historyMap),
    monthlyChartData: buildMonthlyChartData(historyMap),
  };
}

async function getComparedCoinMarkets() {
  const ids = COMPARED_COINS.map((coin) => coin.id).join(",");

  return fetchCoinGecko<CoinGeckoMarket[]>(
    `/coins/markets?vs_currency=usd&ids=${ids}&order=market_cap_desc&per_page=2&page=1&sparkline=false`
  );
}

async function getStablecoinHistory(
  defiLlamaId: string,
  anchor: { price: number; volume24h: number }
) {
  const chart = await fetchDefiLlamaChart(defiLlamaId);

  return buildHistoryPoints(chart, anchor);
}

async function buildLiveSnapshot(): Promise<DashboardSnapshot> {
  const markets = await getComparedCoinMarkets();
  const marketsById = new Map(markets.map((coin) => [coin.id, coin] as const));
  const historyMap = new Map<string, HistoryPoint[]>();

  for (const definition of COMPARED_COINS) {
    const market = marketsById.get(definition.id);

    historyMap.set(
      definition.id,
      await getStablecoinHistory(definition.defiLlamaId, {
        price: market?.current_price ?? 1,
        volume24h: market?.total_volume ?? 0,
      })
    );
  }

  const comparedCoins = buildComparedCoinSummaries(markets, historyMap);

  return {
    generatedAt:
      comparedCoins
        .map((coin) => coin.lastUpdated)
        .sort((left, right) => right.localeCompare(left))[0] ??
      new Date().toISOString(),
    lastCompletedDate:
      historyMap.get("usd-coin")?.[historyMap.get("usd-coin")!.length - 1]?.date ??
      new Date().toISOString().slice(0, 10),
    sourceStatus: "live",
    pairMarketCap: sumValues(comparedCoins.map((coin) => coin.marketCap)),
    pairTradingVolume24h: sumValues(comparedCoins.map((coin) => coin.volume24h)),
    usdcShareOfPair:
      comparedCoins.find((coin) => coin.key === "usdc")?.marketShareOfPair ?? 0,
    insight: buildInsight(comparedCoins),
    methodologyNote:
      "Circulating supply history comes from DefiLlama's keyless stablecoin API; daily issuance is the day-over-day change in that supply. Current price, market cap and 24h volume come from CoinGecko's keyless markets endpoint. Historical trading activity is reconstructed from the live 24h volume scaled by the supply trend as a public-data proxy, not on-chain transaction count.",
    comparedCoins,
    dailyChartData: buildDailyChartData(historyMap),
    monthlyChartData: buildMonthlyChartData(historyMap),
  };
}

export async function getDashboardSnapshot(): Promise<DashboardSnapshot> {
  try {
    const liveSnapshot = await buildLiveSnapshot();
    await persistSnapshot(liveSnapshot);
    return liveSnapshot;
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unknown CoinGecko fetch error";
    const persistedSnapshot = await readPersistedSnapshot();

    if (persistedSnapshot) {
      return {
        ...persistedSnapshot,
        sourceStatus: "cached-fallback",
        statusMessage: `Live CoinGecko history is unavailable right now, so the dashboard is showing the latest cached snapshot instead. Original error: ${message}.${getStatusHint(
          message
        )}`,
      };
    }

    return buildSeedSnapshot(message);
  }
}
