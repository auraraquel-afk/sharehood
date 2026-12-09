const Objeto = require('../models/Objeto');

// HU04 - Publicar un objeto
// POST /api/objetos

async function publicarObjeto(req, res) {

    const {
        nombre,
        descripcion,
        categoria,
        tipo: tipoRecibido,
        fotos,
    } = req.body;

    // Acepta tanto los valores internos como las etiquetas mostradas en la app.
    const tipo = typeof tipoRecibido === 'string'
        ? tipoRecibido.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        : '';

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
        prestado: false,
        estado: 'disponible',
        propietario: req.usuarioId,
    });

    return res.status(201).json({
        ok: true,
        mensaje: 'Objeto publicado correctamente',
        objeto,
    });
}

// HU05 - Editar objeto
// PUT /api/objetos/:id

async function editarObjeto(req, res) {

    const objeto = await Objeto.findById(req.params.id);

    if (!objeto) {
        return res.status(404).json({
            ok: false,
            mensaje: 'Objeto no encontrado',
        });
    }

    if (objeto.propietario.toString() !== req.usuarioId) {
        return res.status(403).json({
            ok: false,
            mensaje: 'Solo el propietario puede editar este objeto',
        });
    }

    const tipoRecibido = req.body.tipo;
    const tipoNormalizado = typeof tipoRecibido === 'string'
        ? tipoRecibido.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        : objeto.tipo;

    if (!['prestamo', 'trueque'].includes(tipoNormalizado)) {
        return res.status(400).json({ok: false, mensaje: 'Tipo inválido'});
    }

    objeto.nombre = req.body.nombre || objeto.nombre;
    objeto.descripcion = req.body.descripcion || objeto.descripcion;
    objeto.categoria = req.body.categoria || objeto.categoria;
    objeto.tipo = tipoNormalizado;
    objeto.fotos = req.body.fotos || objeto.fotos;

    await objeto.save();

    return res.json({
        ok: true,
        mensaje: 'Objeto actualizado correctamente',
        objeto,
    });
}

// PATCH /api/objetos/:id/estado
async function cambiarEstadoObjeto(req, res) {
    const estados = {
        disponible: {disponible: true, prestado: false},
        prestado: {disponible: false, prestado: true},
        intercambiado: {disponible: false, prestado: false},
    };
    const estado = String(req.body.estado || '').toLowerCase();

    if (!estados[estado]) {
        return res.status(400).json({ok: false, mensaje: 'Estado inválido'});
    }

    const objeto = await Objeto.findById(req.params.id);
    if (!objeto) {
        return res.status(404).json({ok: false, mensaje: 'Objeto no encontrado'});
    }
    if (String(objeto.propietario) !== String(req.usuarioId)) {
        return res.status(403).json({ok: false, mensaje: 'Solo el propietario puede cambiar el estado'});
    }

    objeto.estado = estado;
    objeto.disponible = estados[estado].disponible;
    objeto.prestado = estados[estado].prestado;
    await objeto.save();
    await objeto.populate('propietario', 'nombre barrio foto promedioCalificacion totalCalificaciones');

    return res.json({ok: true, mensaje: 'Estado actualizado correctamente', objeto});
}

// HU05 - Eliminar objeto
// DELETE /api/objetos/:id

async function eliminarObjeto(req, res) {

    const objeto = await Objeto.findById(req.params.id);

    if (!objeto) {
        return res.status(404).json({
            ok: false,
            mensaje: 'Objeto no encontrado',
        });
    }

    if (objeto.propietario.toString() !== req.usuarioId) {
        return res.status(403).json({
            ok: false,
            mensaje: 'Solo el propietario puede eliminar este objeto',
        });
    }

    if (objeto.prestado || objeto.estado === 'intercambiado') {
        return res.status(400).json({
            ok: false,
            mensaje: 'No se puede eliminar un objeto prestado o intercambiado',
        });
    }

    await objeto.deleteOne();

    return res.json({
        ok: true,
        mensaje: 'Objeto eliminado correctamente',
    });
}


// HU06 - Ver mis publicaciones
// GET /api/objetos/mis-publicaciones

async function misPublicaciones(req, res) {

    const objetos = await Objeto.find({
        propietario: req.usuarioId,
    }).populate('propietario', 'nombre barrio foto promedioCalificacion totalCalificaciones');

    return res.json({
        ok: true,
        total: objetos.length,
        objetos,
    });
}


// HU07 - Explorar catálogo
// GET /api/objetos/catalogo

async function catalogoObjetos(req, res) {

    const objetos = await Objeto.find({
        disponible: true,
        propietario: {
            $ne: req.usuarioId,
        },
    }).populate(
        'propietario',
        'barrio nombre foto promedioCalificacion totalCalificaciones'
    );

    return res.json({
        ok: true,
        total: objetos.length,
        objetos,
    });
}

// HU08 - Buscar y filtrar objetos
// GET /api/objetos/busqueda

async function buscarObjetos(req, res) {

    const {
        nombre,
        categoria,
        tipo,
        barrio,
    } = req.query;

    const filtro = {
        disponible: true,
        propietario: {$ne: req.usuarioId},
    };

    if (categoria) {
        filtro.categoria = categoria;
    }

    if (tipo) {
        filtro.tipo = tipo;
    }

    const objetos = await Objeto.find(filtro)
        .populate(
            'propietario',
            'nombre barrio foto promedioCalificacion totalCalificaciones'
        );

    const resultados = objetos.filter((objeto) => {

        const coincideNombre =
            !nombre ||
            objeto.nombre
                .toLowerCase()
                .includes(nombre.toLowerCase());

        const coincideBarrio =
            !barrio ||
            objeto.propietario?.barrio
                ?.toLowerCase()
                .includes(barrio.toLowerCase());

        return coincideNombre && coincideBarrio;
    });

    return res.json({
        ok: true,
        total: resultados.length,
        objetos: resultados,
    });
}

// HU09 - Ver detalle de un objeto
// GET /api/objetos/:id

async function detalleObjeto(req, res) {

    const objeto = await Objeto.findById(
        req.params.id
    ).populate(
        'propietario',
        'nombre foto promedioCalificacion totalCalificaciones barrio'
    );

    if (!objeto) {
        return res.status(404).json({
            ok: false,
            mensaje: 'Objeto no encontrado',
        });
    }

    return res.json({
        ok: true,
        objeto,
    });
}

module.exports = { publicarObjeto, editarObjeto, cambiarEstadoObjeto, eliminarObjeto, misPublicaciones,catalogoObjetos, buscarObjetos, detalleObjeto,};

