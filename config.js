// config.js
require('dotenv').config();

module.exports.CFG = {
  port: process.env.PORT || 3000,
  lat: Number(process.env.LAT || -2.14882),
  lon: Number(process.env.LON || -79.60273),
  timezone: process.env.TZ || 'America/Guayaquil',
  rapidApiKey: process.env.RAPIDAPI_KEY || null,
};
