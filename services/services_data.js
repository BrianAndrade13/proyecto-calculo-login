// services/services_data.js (CJS)
const { CFG } = require('../config');

const fmt = (d) => new Date(d).toISOString().slice(0, 10);
exports.fmt = fmt;

async function fetchJson(url, init) {
  const res = await fetch(url, init);
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`${url} -> ${res.status} ${text}`);
  }
  return await res.json();
}

async function fetchDailyHistory(startDate, endDate) {
  const start = fmt(startDate);
  const end   = fmt(endDate);

  // Si tienes RAPIDAPI_KEY, usa Meteostat (opcional)
  if (CFG.rapidApiKey) {
    const url = `https://meteostat.p.rapidapi.com/point/daily?lat=${CFG.lat}&lon=${CFG.lon}&start=${start}&end=${end}`;
    const data = await fetchJson(url, {
      method: 'GET',
      headers: {
        'x-rapidapi-host': 'meteostat.p.rapidapi.com',
        'x-rapidapi-key' : CFG.rapidApiKey,
      }
    });
    return (data?.data ?? [])
      .map(r => ({
        date: r.date,
        tavg: r.tavg != null ? r.tavg : (r.tmin != null && r.tmax != null ? (r.tmin + r.tmax) / 2 : null),
        tmin: r.tmin ?? null,
        tmax: r.tmax ?? null,
      }))
      .filter(x => x.tavg != null);
  }

  // Open-Meteo Archive ERA5 (sin key)
  const url =
    `https://archive-api.open-meteo.com/v1/era5?latitude=${CFG.lat}&longitude=${CFG.lon}` +
    `&start_date=${start}&end_date=${end}` +
    `&daily=temperature_2m_mean,temperature_2m_min,temperature_2m_max` +
    `&timezone=${encodeURIComponent(CFG.timezone)}`;

  const data = await fetchJson(url);
  const time = data?.daily?.time ?? [];
  const mean = data?.daily?.temperature_2m_mean ?? [];
  const tmin = data?.daily?.temperature_2m_min ?? [];
  const tmax = data?.daily?.temperature_2m_max ?? [];

  return time.map((date, i) => ({
    date,
    tavg: mean[i],
    tmin: tmin[i],
    tmax: tmax[i],
  })).filter(x => x.tavg != null);
}

exports.fetchDailyHistory = fetchDailyHistory;
