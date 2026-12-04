const express = require('express');

const {
    crearSolicitud,
} = require('../controllers/solicitudController');

const verificarToken =
require('../middleware/auth');

const router = express.Router();

// HU10 - Enviar solicitud
router.post(
    '/',
    verificarToken,
    crearSolicitud
);

module.exports = router;