const Notificacion =
require('../models/Notificacion');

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

module.exports = {
    obtenerNotificaciones,
    marcarLeida,
};