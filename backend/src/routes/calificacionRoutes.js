const express = require('express');

const {
    crearCalificacion,
    resumenCalificaciones,
} = require('../controllers/calificacionController');

const verificarToken =
require('../middleware/auth');

const router = express.Router();

// HU13 - Calificar usuario

router.get('/usuario/:id/resumen', resumenCalificaciones);

router.post(
    '/',
    verificarToken,
    crearCalificacion
);

module.exports = router;
