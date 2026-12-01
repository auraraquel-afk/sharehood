const express = require('express');

const {
    publicarObjeto,
    editarObjeto,
    eliminarObjeto,
} = require('../controllers/objetoController');

const verificarToken =
require('../middleware/auth');

const router = express.Router();

// HU04 - Publicar un objeto
router.post(
    '/',
    verificarToken,
    publicarObjeto
);

// HU05 - Editar objeto
router.put(
    '/:id',
    verificarToken,
    editarObjeto
);

// HU05 - Eliminar objeto
router.delete(
    '/:id',
    verificarToken,
    eliminarObjeto
);

module.exports = router;