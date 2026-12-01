const express = require('express');

const {
    publicarObjeto,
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

module.exports = router;