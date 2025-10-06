const express = require('express');
const path = require('path');
require('dotenv').config();
const cors = require('cors');
const morgan = require('morgan');

const { dbConnection } = require('./database/config');
dbConnection();

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/login', require('./routes/auth'));
app.use('/api', require('./routes/forecast')); // <-- rutas ML

const publicPath = path.resolve(__dirname, 'public');
app.use(express.static(publicPath));

const http = require('http');
const server = http.createServer(app);

module.exports.io = require('socket.io')(server, { cors: { origin: '*' } });
require('./sockets/socket');

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: err.message || 'Error interno' });
});

const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';
server.listen(PORT, HOST, () => {
  console.log(`Servidor corriendo en http://${HOST}:${PORT}`);
});
