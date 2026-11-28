const express = require('express'); 
const { registro,login,perfil, actualizarPerfil,} = require('../controllers/authController'); 
const verificarToken = require('../middleware/auth'); 

const router = express.Router(); 

router.post('/registro', registro); // HU01 
router.post('/login', login); // HU02 
router.get('/perfil', verificarToken, perfil); // ruta protegida con JWT 
router.put('/perfil', verificarToken, actualizarPerfil); // HU03 - Ver y editar perfil

module.exports = router;