const Notificacion =
require('../models/Notificacion');

const Solicitud =
require('../models/Solicitud');
const Objeto =
require('../models/Objeto');

// HU14 - Consultar notificaciones
// GET /api/notificaciones

async function obtenerNotificaciones(
    req,
    res
) {

    const notificaciones =
        await Notificacion.find({
            usuario: req.usuarioId,
        })
        .sort({ createdAt: -1 });

    return res.json({
        ok: true,
        total: notificaciones.length,
        notificaciones,
    });
}

// HU14 - Marcar como leída
// PUT /api/notificaciones/:id

async function marcarLeida(
    req,
    res
) {

    const notificacion =
        await Notificacion.findByIdAndUpdate(
            req.params.id,
            {
                leida: true,
            },
            {
                new: true,
            }
        );

    if (!notificacion) {
        return res.status(404).json({
            ok: false,
            mensaje:
                'Notificación no encontrada',
        });
    }

    return res.json({
        ok: true,
        mensaje:
            'Notificación actualizada',
        notificacion,
    });
}

// HU15 - Recordatorios de devolución
// GET /api/notificaciones/recordatorios

async function obtenerRecordatorios(
    req,
    res
) {

    const manana = new Date();

    manana.setDate(
        manana.getDate() + 1
    );

    const idsPropios = await Objeto.find({propietario: req.usuarioId}).distinct('_id');
    const solicitudes = await Solicitud.find({
            estado: 'aceptada',
            fechaDevolucion: {
                $ne: null,
                $lte: manana,
            },
            $or: [
                {solicitante: req.usuarioId},
                {objeto: {$in: idsPropios}},
            ],
        })
        .populate('solicitante', 'nombre')
        .populate({
            path: 'objeto',
            populate: {path: 'propietario', select: 'nombre'},
        });

    return res.json({
        ok: true,
        total: solicitudes.length,
        solicitudes,
    });
}

module.exports = {
    obtenerNotificaciones,
    marcarLeida,
    obtenerRecordatorios,
};
