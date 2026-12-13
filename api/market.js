
export default async function handler(req, res) {
  const key = process.env.TWELVE_DATA_API_KEY;

  if (!key) {
    return res.status(503).json({
      error: "Market data key is not configured yet."
    });
  }

  const symbol = String(req.query.symbol || "BTC/USD").slice(0, 32);
  const interval = ["1day", "1week", "1month"].includes(req.query.interval)
    ? req.query.interval
    : "1day";

  const url = new URL("https://api.twelvedata.com/time_series");
  url.searchParams.set("symbol", symbol);
  url.searchParams.set("interval", interval);
  url.searchParams.set("outputsize", "90");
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
