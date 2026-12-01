const Objeto = require('../models/Objeto');

// HU04 - Publicar un objeto
// POST /api/objetos

async function publicarObjeto(req, res) {

    const {
        nombre,
        descripcion,
        categoria,
        tipo,
        fotos,
    } = req.body;

    if (!nombre || !categoria || !tipo) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Nombre, categoría y tipo son obligatorios',
        });
    }

    if (
        tipo !== 'prestamo' &&
        tipo !== 'trueque'
    ) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Tipo inválido',
        });
    }

    const objeto = await Objeto.create({
        nombre,
        descripcion,
        categoria,
        tipo,
        fotos: fotos || [],
        disponible: true,
        propietario: req.usuarioId,
    });

    return res.status(201).json({
        ok: true,
        mensaje: 'Objeto publicado correctamente',
        objeto,
    });
}

module.exports = {
    publicarObjeto,
};