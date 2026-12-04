const express = require('express');

const {
    obtenerNotificaciones,
    marcarLeida,
} = require(
    '../controllers/notificacionController'
);

const verificarToken =
require('../middleware/auth');

const router = express.Router();

// HU14 - Consultar notificaciones

router.get(
    '/',
    verificarToken,
    obtenerNotificaciones
);

// HU14 - Marcar notificación leída

router.put(
    '/:id',
    verificarToken,
    marcarLeida
);

module.exports = router;