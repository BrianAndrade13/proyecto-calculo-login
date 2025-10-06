// controllers/auth.js
const { response } = require('express');
const { validationResult } = require('express-validator');
const bcrypt = require('bcryptjs');
const Usuario = require('../models/usuario');
const { generarJWT } = require('../helpers/jwt');

const crearUsuarios = async (req, res = response) => {
  const { correo, nombre, contraseña } = req.body;
  try {
    const existeCorreo = await Usuario.findOne({ correo });
    if (existeCorreo) {
      return res.status(400).json({ ok: false, msg: `Este Correo: ${correo} ya existe` });
    }

    const usuario = new Usuario(req.body);
    const salt = bcrypt.genSaltSync();
    usuario.contraseña = bcrypt.hashSync(contraseña, salt);
    await usuario.save();

    // token con claims útiles (opcional, pero conveniente)
    const token = await generarJWT(usuario.id, { nombre: usuario.nombre, correo: usuario.correo });

    res.json({ ok: true, usuario, token });
  } catch (error) {
    console.log(error);
    res.status(500).json({ ok: false, msg: 'Hable con el Administrador' });
  }
};

const loginUsuarios = async (req, res = response) => {
  const { correo, contraseña } = req.body;
  try {
    const usuarioDB = await Usuario.findOne({ correo });
    if (!usuarioDB) {
      return res.status(404).json({ ok: false, msg: `El Correo: ${correo} no está registrado` });
    }

    const validContraseña = bcrypt.compareSync(contraseña, usuarioDB.contraseña);
    if (!validContraseña) return res.status(400).json({ ok: false, msg: 'Contraseña incorrecta' });

    const token = await generarJWT(usuarioDB.id, { nombre: usuarioDB.nombre, correo: usuarioDB.correo });
    res.json({ ok: true, usuario: usuarioDB, token });
  } catch (error) {
    console.log(error);
    res.status(500).json({ ok: false, msg: 'Hable con el Administrador' });
  }
};

const renewToken = async (req, res = response) => {
  try {
    const uid = req.uid;
    const usuario = await Usuario.findById(uid);
    if (!usuario) return res.status(404).json({ ok: false, msg: 'Usuario no existe' });

    const token = await generarJWT(uid, { nombre: usuario.nombre, correo: usuario.correo });
    res.json({ ok: true, usuario, token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false, msg: 'Error interno' });
  }
};

// ====== NUEVO: devuelve el usuario del token ======
const getMe = async (req, res = response) => {
  try {
    const uid = req.uid;
    const usuario = await Usuario.findById(uid).select('-contraseña'); // sin password
    if (!usuario) return res.status(404).json({ ok: false, msg: 'Usuario no existe' });
    res.json({ ok: true, usuario });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, msg: 'Error interno' });
  }
};

// ====== NUEVO: devuelve usuario por id ======
const getUserById = async (req, res = response) => {
  try {
    const { id } = req.params;
    const usuario = await Usuario.findById(id).select('-contraseña');
    if (!usuario) return res.status(404).json({ ok: false, msg: 'Usuario no existe' });
    res.json({ ok: true, usuario });
  } catch (e) {
    console.error(e);
    res.status(500).json({ ok: false, msg: 'Error interno' });
  }
};

module.exports = {
  crearUsuarios,
  loginUsuarios,
  renewToken,
  getMe,
  getUserById,
};
