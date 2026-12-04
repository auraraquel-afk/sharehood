const express = require('express');

const {
    publicarObjeto,
    editarObjeto,
    eliminarObjeto,
    misPublicaciones,
    catalogoObjetos,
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

// HU06 - Ver mis publicaciones
router.get(
    '/mis-publicaciones',
    verificarToken,
    misPublicaciones
);

// HU07 - Explorar catálogo
router.get(
    '/catalogo',
    verificarToken,
    catalogoObjetos
);

module.exports = router;