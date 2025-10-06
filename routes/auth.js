// routes/auth.js  (path base: /api/login)
const { Router } = require('express');
const { crearUsuarios, loginUsuarios, renewToken, getMe, getUserById } = require('../controllers/auth');
const { check } = require('express-validator');
const { validarCampos } = require('../middlewares/validar-campos');
const { validarJWT } = require('../middlewares/validar-jwt');

const router = Router();

router.post('/new', [
  check('nombre', 'El Nombre es Obligatorio').not().isEmpty(),
  check('correo', 'El Correo es Obligatorio').isEmail(),
  check('contraseña', 'La Contraseña es Obligatoria').not().isEmpty(),
  validarCampos
], crearUsuarios);

router.post('/', [
  check('contraseña', 'La Contraseña es Obligatoria').not().isEmpty(),
  check('correo', 'El Correo es Obligatorio').isEmail(),
  validarCampos
], loginUsuarios);

router.get('/renew', validarJWT, renewToken);

// ===== Rutas nuevas =====
router.get('/me', validarJWT, getMe);
router.get('/user/:id', validarJWT, getUserById);

module.exports = router;
