const express = require('express');

const {
    crearSolicitud,
    solicitudesRecibidas,
    aceptarSolicitud,
    rechazarSolicitud,
    historialSolicitudes,
    marcarDevuelto,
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

// HU11 - Ver solicitudes recibidas
router.get(
    '/',
    verificarToken,
    solicitudesRecibidas
);

// HU11 - Aceptar solicitud
router.put(
    '/:id/aceptar',
    verificarToken,
    aceptarSolicitud
);

// HU11 - Rechazar solicitud
router.put(
    '/:id/rechazar',
    verificarToken,
    rechazarSolicitud
);

// HU12 - Historial
router.get(
    '/historial',
    verificarToken,
    historialSolicitudes
);

// HU12 - Marcar devolución
router.put(
    '/:id/devolver',
    verificarToken,
    marcarDevuelto
);

module.exports = router;