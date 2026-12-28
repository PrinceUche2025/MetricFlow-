# MetricFlow

MetricFlow is a B2B analytics dashboard for reviewing sales and ledger activity without having to piece everything together in spreadsheets. It brings revenue trends, transaction details, CSV imports, and concise ledger briefs into one workspace.

Calculations use integer cents, and transaction dates are normalized to UTC. The dashboard includes completed, pending, and refunded records, along with All-Time, `30D`, and custom date ranges. Imported data stays in the browser.

## Try It

The production site is at [metricflow-phi.vercel.app](https://metricflow-phi.vercel.app). The landing page is `/`, analytics and briefs are at `/overview`, and the searchable ledger is at `/transactions`.

## Importing Data

You can import a CSV by dropping in a file or pasting its contents. Use these six columns; they can appear in any order:

```csv
id,customer,category,status,date,amount
TX-2001,Northstar Labs,Subscriptions,completed,2026-12-10,2400.00
TX-2002,Kestrel Freight,Enterprise,completed,2026-12-15,6800.00
TX-2003,Harbor Studio,Usage Billing,pending,2026-12-21,950.00
TX-2004,Cedar Health,Services,refunded,2026-12-23,450.00
```

The required columns are `customer`, `date`, and `amount`. Enter amounts as decimal currency values; MetricFlow converts them to integer cents for calculations. Dates can be standard date strings or timestamps and are normalized to UTC. If you leave out `id`, one is generated. Missing categories default to `Services`, and missing statuses default to `completed`.

## Run It Locally

You’ll need Node.js and npm. Install the dependencies, then start the development server:

```bash
npm install
npm run dev
```

The overview always has a deterministic brief. To enable AI synthesis locally, add a Gemini API key to `.env.local`:

```env
GEMINI_API_KEY=your-gemini-api-key
# Optional; defaults to gemini-3.5-flash-lite
GEMINI_MODEL=gemini-3.5-flash-lite
```

You can optionally set `GEMINI_MODEL`; otherwise, MetricFlow uses `gemini-3.5-flash-lite`. Keep the key server-side and out of source control. Without a configured key or reachable API, the deterministic brief remains available.

## Useful Commands

```bash
npm run dev      # Start the Vite development server
npm run build    # Type-check and create a production build
npm run preview  # Preview the production build locally
npm test         # Run tests
npm run lint     # Run ESLint
```

## How It Works

The interface is built with React, TypeScript, Vite, Tailwind CSS, and Recharts. The AI brief is an optional server-side request to Gemini through `/api/brief`; the deterministic brief works without it. The app also has a dark/light theme toggle that remembers your choice.

The main code is organized by feature. `src/features` contains the home, overview, and transaction pages; `src/services` handles analytics, the ledger, and brief generation. `api/brief.ts` is the Vercel function, and `vite.config.ts` provides the matching local development middleware.

```text
metricflow/
├── api/brief.ts
├── public/
├── src/
│   ├── app/
│   ├── components/
│   ├── features/
│   ├── services/
│   ├── types/
│   └── utils/
├── vite.config.ts
└── package.json
```