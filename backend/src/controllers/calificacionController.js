const Calificacion = require('../models/Calificacion');
const Usuario = require('../models/Usuario');
const Solicitud = require('../models/Solicitud');

// HU13 - Calificar usuario
// POST /api/calificaciones

async function crearCalificacion(req, res) {

    const {
        solicitudId,
        usuarioCalificado,
        estrellas,
        comentario,
    } = req.body;

    if (!solicitudId || !/^[a-f\d]{24}$/i.test(String(solicitudId))) {
        return res.status(400).json({ok: false, mensaje: 'La solicitud no es válida.'});
    }
    const puntuacion = Number(estrellas);
    if (!Number.isInteger(puntuacion) || puntuacion < 1 || puntuacion > 5) {
        return res.status(400).json({ok: false, mensaje: 'Elige una calificación de 1 a 5 estrellas.'});
    }
    const textoComentario = typeof comentario === 'string' ? comentario.trim() : '';
    if (textoComentario.length > 500) {
        return res.status(400).json({ok: false, mensaje: 'El comentario no puede superar 500 caracteres.'});
    }

    const solicitud = await Solicitud.findById(solicitudId).populate({
        path: 'objeto',
        select: 'propietario',
    });

    if (!solicitud) {
        return res.status(404).json({
            ok: false,
            mensaje: 'Solicitud no encontrada',
        });
    }

    if (solicitud.estado !== 'devuelto') {
        return res.status(400).json({
            ok: false,
            mensaje:
                'Solo se puede calificar una transacción finalizada',
        });
    }

    // Solo quien pidió el objeto puede calificar al dueño de esa publicación.
    if (String(solicitud.solicitante) !== String(req.usuarioId)) {
        return res.status(403).json({ok: false, mensaje: 'Solo quien hizo la solicitud puede calificar al dueño.'});
    }
    const propietarioId = solicitud.objeto && solicitud.objeto.propietario;
    if (!propietarioId || String(propietarioId) !== String(usuarioCalificado)) {
        return res.status(400).json({ok: false, mensaje: 'La calificación debe corresponder al dueño del objeto.'});
    }

    const existe = await Calificacion.findOne({
        solicitud: solicitudId,
    });

    if (existe) {
        return res.status(409).json({
            ok: false,
            mensaje:
                'La transacción ya fue calificada',
        });
    }

    const calificacion =
        await Calificacion.create({
            calificador: req.usuarioId,
            usuarioCalificado,
            solicitud: solicitudId,
            estrellas: puntuacion,
            comentario: textoComentario,
        });

    const calificaciones =
        await Calificacion.find({
            usuarioCalificado,
        });

    const promedio =
        calificaciones.reduce(
            (suma, item) =>
                suma + item.estrellas,
            0
        ) / calificaciones.length;

    await Usuario.findByIdAndUpdate(
        usuarioCalificado,
        {
            promedioCalificacion:
                Number(promedio.toFixed(1)),
            totalCalificaciones: calificaciones.length,
        }
    );

    return res.status(201).json({
        ok: true,
        mensaje:
            'Calificación registrada correctamente',
        calificacion,
    });
}

// GET /api/calificaciones/usuario/:id/resumen - promedio visible del perfil.
async function resumenCalificaciones(req, res) {
    if (!/^[a-f\d]{24}$/i.test(String(req.params.id || ''))) {
        return res.status(400).json({ok: false, mensaje: 'El usuario no es válido.'});
    }

    const usuario = await Usuario.findById(req.params.id)
        .select('nombre promedioCalificacion totalCalificaciones');
    if (!usuario) {
        return res.status(404).json({ok: false, mensaje: 'Usuario no encontrado.'});
    }

    const calificaciones = await Calificacion.find({usuarioCalificado: usuario._id})
        .select('estrellas')
        .lean();
    const promedio = calificaciones.length
        ? calificaciones.reduce((suma, item) => suma + item.estrellas, 0) / calificaciones.length
        : 0;

    return res.json({
        ok: true,
        usuario: {
            id: usuario._id,
            nombre: usuario.nombre,
            promedioCalificacion: Number(promedio.toFixed(1)),
            totalCalificaciones: calificaciones.length,
        },
    });
}

module.exports = {
    crearCalificacion,
    resumenCalificaciones,
};
