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

    const solicitud = await Solicitud.findById(
        solicitudId
    );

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
            estrellas,
            comentario,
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
        }
    );

    return res.status(201).json({
        ok: true,
        mensaje:
            'Calificación registrada correctamente',
        calificacion,
    });
}

module.exports = {
    crearCalificacion,
};