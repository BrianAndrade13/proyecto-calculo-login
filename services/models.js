// services/models.js  ✅ SOLO INFERENCIA (sin entrenamiento local)
const { CFG } = require('../config');

const MODEL_URL = process.env.MODEL_URL; // p.ej. http://127.0.0.1:8000/predict
const MODEL_TIMEOUT_MS = parseInt(process.env.MODEL_TIMEOUT_MS || '5000', 10);

// Helper: POST JSON con timeout
async function postJson(url, body, timeoutMs = MODEL_TIMEOUT_MS) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!resp.ok) {
      const txt = await resp.text();
      throw new Error(`Modelo ${resp.status}: ${txt}`);
    }
    return await resp.json();
  } finally {
    clearTimeout(id);
  }
}

// Normaliza a YYYY-MM-DD (UTC)
function toDayStrUTC(date) {
  const d = date instanceof Date ? date : new Date(date);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
    .toISOString()
    .slice(0, 10);
}

// ❌ Mantengo las firmas públicas que usabas
async function trainIfNeeded() {
  // No entrenamos nada aquí. Sólo validamos que haya URL del modelo.
  if (!MODEL_URL) {
    throw new Error('MODEL_URL no definido. Configura tu microservicio de IA.');
  }
  return { ok: true };
}

// ✅ Una fecha
async function predictTemp(date) {
  if (!MODEL_URL) throw new Error('MODEL_URL no definido');
  const dayStr = toDayStrUTC(date);
  const payload = { date: dayStr, lat: CFG.lat, lon: CFG.lon };

  const data = await postJson(MODEL_URL, payload);
  // Esperamos { yHat: number, unit?: "°C" }
  if (typeof data?.yHat !== 'number') {
    throw new Error('Respuesta del modelo inválida: falta yHat');
  }
  return data.yHat; // número en °C
}

// ✅ Rango de fechas (incluye ambos extremos)
async function predictRange(start, end) {
  await trainIfNeeded();

  const s = toDayStrUTC(start);
  const e = toDayStrUTC(end);

  // Puedes optimizar con un endpoint /predictRange del microservicio si lo tienes.
  const days = [];
  {
    const sd = new Date(s + 'T00:00:00.000Z');
    const ed = new Date(e + 'T00:00:00.000Z');
    for (let d = new Date(sd); d <= ed; d = new Date(d.getTime() + 86400000)) {
      days.push(toDayStrUTC(d));
    }
  }

  // Llamadas en paralelo con límite simple (para no saturar el modelo)
  const concurrency = Math.min(4, days.length || 1);
  const results = new Array(days.length);
  let idx = 0;

  async function worker() {
    while (idx < days.length) {
      const i = idx++;
      const dayStr = days[i];
      const payload = { date: dayStr, lat: CFG.lat, lon: CFG.lon };
      const data = await postJson(MODEL_URL, payload);
      if (typeof data?.yHat !== 'number') {
        throw new Error(`Respuesta inválida para ${dayStr}`);
      }
      results[i] = { date: dayStr, temp: Number(data.yHat.toFixed(1)) };
    }
  }

  await Promise.all(Array.from({ length: concurrency }, () => worker()));
  return results;
}

module.exports = { trainIfNeeded, predictTemp, predictRange };
