
export default async function handler(req, res) {
  const symbol = String(req.query.symbol || "BTC/USD").slice(0, 32);
  const range = String(req.query.range || "1month");
  const interval = String(req.query.interval || "1h");

  const rangeDays = {
    "1day": 1,
    "1week": 7,
    "1month": 30,
    "3month": 90,
    "6month": 180,
    "1year": 365,
    "5year": 1825,
    "all": null
  };

  if (!Object.prototype.hasOwnProperty.call(rangeDays, range)) {
    return res.status(400).json({
      error: "Unsupported historical range."
    });
  }

  // S&P 500: FRED daily historical data
  if (symbol.toUpperCase() === "SPX") {
    const fredKey = process.env.FRED_API_KEY;

    if (!fredKey) {
      return res.status(503).json({
        error: "FRED_API_KEY is not configured."
      });
    }

    try {
      const today = new Date();
      const start = new Date(today);
      start.setUTCFullYear(start.getUTCFullYear() - 10);

      const dateOnly = date =>
        date.toISOString().slice(0, 10);

      const url = new URL(
        "https://api.stlouisfed.org/fred/series/observations"
      );

      url.searchParams.set("series_id", "SP500");
      url.searchParams.set("api_key", fredKey);
      url.searchParams.set("file_type", "json");
      url.searchParams.set("observation_start", dateOnly(start));
      url.searchParams.set("observation_end", dateOnly(today));
      url.searchParams.set("sort_order", "asc");

      const upstream = await fetch(url);
      const data = await upstream.json();

      if (!upstream.ok || data.error_code || !Array.isArray(data.observations)) {
        return res.status(502).json({
          error: data.error_message ||
            "FRED did not return S&P 500 historical data."
        });
      }

      const allValues = data.observations
        .filter(item => item.value !== ".")
        .map(item => {
          const close = Number(item.value);

          return {
            datetime: item.date,
            date: item.date,
            open: close,
            high: close,
            low: close,
            close
          };
        })
        .filter(item => Number.isFinite(item.close));

      const days = rangeDays[range];
      let values = allValues;

      if (days !== null) {
        const cutoff = new Date();
        cutoff.setUTCDate(cutoff.getUTCDate() - days);
        const cutoffDate = dateOnly(cutoff);

        values = allValues.filter(
          item => item.date >= cutoffDate
        );

        if (!values.length && allValues.length) {
          values = [allValues[allValues.length - 1]];
        }
      }

      const latest = allValues[allValues.length - 1] || null;

      return res.status(200).json({
        values,
        meta: {
          source: "FRED",
          series: "SP500",
          interval: "1day",
          range,
          latestDate: latest?.date || null,
          latestClose: latest?.close ?? null,
          historyPoints: allValues.length
        }
      });

    } catch (error) {
      return res.status(502).json({
        error: "Unable to reach FRED for S&P 500 data."
      });
    }
  }

  // All other assets: existing Twelve Data connection
  const key = process.env.TWELVE_DATA_API_KEY;

  if (!key) {
    return res.status(503).json({
      error: "Market data key is not configured yet."
    });
  }

  const allowedIntervals = new Set([
    "1min",
    "5min",
    "15min",
    "1h",
    "4h",
    "1day",
    "1week"
  ]);

  if (!allowedIntervals.has(interval)) {
    return res.status(400).json({
      error: "Unsupported candle interval."
    });
  }

  const intervalMinutes = {
    "1min": 1,
    "5min": 5,
    "15min": 15,
    "1h": 60,
    "4h": 240,
    "1day": 1440,
    "1week": 10080
  }[interval];

  let outputsize = 5000;

  if (rangeDays[range] !== null) {
    const estimatedBars =
      Math.ceil(rangeDays[range] * 1440 / intervalMinutes) + 5;

    outputsize = Math.min(
      5000,
      Math.max(2, estimatedBars)
    );
  }

  const url = new URL(
    "https://api.twelvedata.com/time_series"
  );

  url.searchParams.set("symbol", symbol);
  url.searchParams.set("interval", interval);
  url.searchParams.set("outputsize", String(outputsize));
  url.searchParams.set("apikey", key);

  try {
    const upstream = await fetch(url);
    const data = await upstream.json();

    if (!upstream.ok || data.status === "error") {
      return res.status(502).json({
        error: data.message ||
          "Market data provider returned an error."
      });
    }

    return res.status(200).json({
      ...data,
      meta: {
        range,
        interval,
        requestedBars: outputsize,
        capped:
          rangeDays[range] !== null &&
          Math.ceil(
            rangeDays[range] * 1440 / intervalMinutes
          ) + 5 > 5000
      }
    });

  } catch (error) {
    return res.status(502).json({
      error: "Unable to reach the market data provider."
    });
  }
}
