// routes/forecast.js  (fragmentos clave)
const { Router } = require('express');
const { predictTemp, predictRange, trainIfNeeded } = require('../services/models');
const { fetchDailyHistory, fmt } = require('../services/services_data');
const { validarJWT, tryJWT } = require('../middlewares/validar-jwt');
const Prediction = require('../models/predictions');

const router = Router();
const dayStrUTC = (d) =>
  new Date(Date.UTC(new Date(d).getUTCFullYear(), new Date(d).getUTCMonth(), new Date(d).getUTCDate()))
    .toISOString().slice(0,10);

const getUserId = (req) => req.uid || (req.user && (req.user._id || req.user.id)) || null;

router.get('/health', async (_req, res, next) => {
  try {
    await trainIfNeeded(); // sólo valida MODEL_URL
    res.json({ ok: true });
  } catch (e) { next(e); }
});

// Intento guardar si hay token (opcional)
router.get('/predict', tryJWT, async (req, res, next) => {
  try {
    const q = req.query.date ? new Date(req.query.date) : new Date();
    const dateStr = dayStrUTC(q);

    const y = await predictTemp(dateStr);
    const temp = Number(y.toFixed(1));

    const userId = getUserId(req);
    if (userId) {
      await Prediction.findOneAndUpdate(
        { user: userId, date: new Date(dateStr) },
        { user: userId, date: new Date(dateStr), temp, source: 'model-http', meta: { unit: '°C' } },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
    }

    res.json({ date: dateStr, temp, unit: '°C' });
  } catch (e) { next(e); }
});

router.get('/predict/range', async (req, res, next) => {
  try {
    const { start, end } = req.query;
    if (!start || !end) return res.status(400).json({ error: 'start y end requeridos' });

    const series = await predictRange(start, end);
    res.json({ unit: '°C', series });
  } catch (e) { next(e); }
});

router.get('/history', async (req, res, next) => {
  try {
    const { start, end } = req.query;
    if (!start || !end) return res.status(400).json({ error: 'start y end requeridos' });
    const data = await fetchDailyHistory(new Date(start), new Date(end));
    const series = data.map(d => ({ date: d.date, temp: Number(d.tavg.toFixed(1)) }));
    res.json({ unit: '°C', series });
  } catch (e) { next(e); }
});

router.get('/predictions/mine', validarJWT, async (req, res, next) => {
  try {
    const userId = getUserId(req);
    const limit = Math.min(Number(req.query.limit || 200), 500);

    const items = await Prediction.find({ user: userId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .lean();

    const out = items.map(p => ({
      date: new Date(p.date).toISOString().slice(0, 10),
      temp: Number(p.temp),
      at: new Date(p.createdAt).toISOString(),
    }));
    res.json({ items: out, unit: '°C' });
  } catch (e) { next(e); }
});

module.exports = router;
