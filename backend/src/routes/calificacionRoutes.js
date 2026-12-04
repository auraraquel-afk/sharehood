const express = require('express');

const {
    crearCalificacion,
} = require('../controllers/calificacionController');

const verificarToken =
require('../middleware/auth');

const router = express.Router();

// HU13 - Calificar usuario

router.post(
    '/',
    verificarToken,
    crearCalificacion
);

module.exports = router;