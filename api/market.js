
export default async function handler(req, res) {
  const key = process.env.TWELVE_DATA_API_KEY;

  if (!key) {
    return res.status(503).json({
      error: "Market data key is not configured yet."
    });
  }

  const symbol = String(req.query.symbol || "BTC/USD").slice(0, 32);
  const ranges = {
  "1day": { interval: "1h", outputsize: 24 },
  "1week": { interval: "1h", outputsize: 168 },
  "1month": { interval: "1day", outputsize: 30 },
  "3month": { interval: "1day", outputsize: 90 },
  "6month": { interval: "1day", outputsize: 180 },
  "1year": { interval: "1week", outputsize: 52 },
  "5year": { interval: "1month", outputsize: 60 },
  "all": { interval: "1month", outputsize: 5000 }
};

const selectedRange = ranges[req.query.interval] || ranges["1day"];

  const url = new URL("https://api.twelvedata.com/time_series");
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("interval", selectedRange.interval);
  url.searchParams.set("outputsize", String(selectedRange.outputsize));
  url.searchParams.set("apikey", key);

  try {
    const upstream = await fetch(url);
    const data = await upstream.json();

    if (!upstream.ok || data.status === "error") {
      return res.status(502).json({
        error: data.message || "Market data provider returned an error."
      });
    }

    return res.status(200).json(data);
  } catch {
    return res.status(502).json({
      error: "Unable to reach the market data provider."
    });
  }
}
