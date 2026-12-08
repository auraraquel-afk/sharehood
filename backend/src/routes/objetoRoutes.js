const express = require('express');

const {
    publicarObjeto,
    editarObjeto,
    cambiarEstadoObjeto,
    eliminarObjeto,
    misPublicaciones,
    catalogoObjetos,
    buscarObjetos,
    detalleObjeto,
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

router.patch(
    '/:id/estado',
    verificarToken,
    cambiarEstadoObjeto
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

// HU08 - Buscar y filtrar objetos
router.get(
    '/busqueda',
    verificarToken,
    buscarObjetos
);

// HU09 - Ver detalle de un objeto
router.get(
    '/:id',
    verificarToken,
    detalleObjeto
);

module.exports = router;
