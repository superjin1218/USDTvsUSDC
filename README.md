# Stablecoin Dashboard

A public, English-language stablecoin dashboard built with Next.js App Router and shadcn/ui.

## What it does

- Compares `USDC` and `USDT` directly instead of showing a broad top-5 overview
- Highlights `90D` and `1Y` net issuance, supply growth, and trading-activity growth
- Shows Toss-inspired KPI cards, synced hover charts, monthly comparison charts, and two scoreboards
- Uses `24h Trading Volume` as the public-data transaction proxy
- Refreshes data once per day through a Vercel cron route

## Local development

1. Install dependencies:

```bash
npm install
```

2. Create a local env file:

```bash
copy .env.example .env.local
```

3. Start the app:

```bash
npm run dev
```

Open `http://localhost:3000`.

## Environment variables

- `CRON_SECRET`: shared secret used by `/api/cron/refresh`

No third-party API key is required. Live data uses CoinGecko's keyless markets endpoint plus DefiLlama's keyless stablecoin API.

## Production deployment on Vercel

1. Import the project into Vercel.
2. Add `CRON_SECRET` in the project environment variables.
3. Deploy.

The included [vercel.json](./vercel.json) runs the refresh route once per day at `0 1 * * *` UTC.

## Notes

- The homepage is runtime-rendered and uses cached, keyless data fetches.
- The chart hover card is synchronized across the daily charts and across the monthly charts.
- Circulating-supply history comes from DefiLlama's keyless stablecoin API; current price, market cap and 24h volume come from CoinGecko's keyless markets endpoint. If either is briefly unreachable the app falls back to the bundled snapshot.
- Daily issuance is derived from the day-over-day change in circulating supply.
- Historical trading activity is reconstructed from the live 24h volume scaled by the supply trend as a public-data proxy, not on-chain transaction count.
