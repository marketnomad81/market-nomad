# Market Nomad

A personal market dashboard for crypto, metals, indexes, and equities.

## Deploy on Vercel

1. Import this GitHub repository at https://vercel.com/new.
2. Vercel should detect the project automatically. No build command is required for this static HTML + serverless API project.
3. In the Vercel project, open **Settings → Environment Variables**.
4. Add `TWELVE_DATA_API_KEY` with your Twelve Data API key. Keep this value private; never commit it to GitHub or put it in browser code.
5. Redeploy after adding the variable.

## Included

- Responsive Market Nomad dashboard
- Editable watchlist saved in the browser
- Daily, weekly, and monthly chart intervals
- Personal notes saved in the browser
- Server-side Twelve Data proxy at `/api/market`

## Starter version notes

The chart falls back to sample data until the provider key is configured. Market data availability depends on your Twelve Data plan and symbol coverage. Candlesticks and calculated technical indicators are follow-up improvements; the first version includes their UI controls as placeholders.
