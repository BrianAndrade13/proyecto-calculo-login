// middlewares/validar-jwt.js
const jwt = require('jsonwebtoken');

const validarJWT = (req, res, next) => {
  const token = req.header('x-token');
  if (!token) return res.status(401).json({ msg: 'No token' });
  try {
    const { uid } = jwt.verify(token, process.env.JWT_KEY);
    req.uid = uid; // <- clave para saber quién es
    next();
  } catch (e) {
    return res.status(401).json({ msg: 'Token inválido' });
  }
};

// versión "suave": si hay token válido, setea req.uid; si no, sigue sin cortar
const tryJWT = (req, _res, next) => {
  const token = req.header('x-token');
  if (token) {
    try {
      const { uid } = jwt.verify(token, process.env.JWT_KEY);
      req.uid = uid;
    } catch (_) {}
  }
  next();
};

module.exports = { validarJWT, tryJWT };
