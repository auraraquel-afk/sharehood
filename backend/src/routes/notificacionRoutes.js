const express = require('express');

const {
    obtenerNotificaciones,
    marcarLeida,
    obtenerRecordatorios,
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

// HU15 - Recordatorios de devolución

router.get(
    '/recordatorios',
    verificarToken,
    obtenerRecordatorios
);

module.exports = router;