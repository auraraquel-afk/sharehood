const Solicitud = require('../models/Solicitud');

// HU10 - Enviar solicitud
// POST /api/solicitudes

async function crearSolicitud(req, res) {

    const {
        objeto,
        tipo,
        fechaEntrega,
        fechaDevolucion,
        objetoOfrecido,
        mensaje,
    } = req.body;

    if (!objeto || !tipo) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Objeto y tipo son obligatorios',
        });
    }

    if (
        tipo === 'prestamo' &&
        fechaEntrega &&
        fechaDevolucion
    ) {
        if (
            new Date(fechaDevolucion) <
            new Date(fechaEntrega)
        ) {
            return res.status(400).json({
                ok: false,
                mensaje:
                    'La fecha de devolución no puede ser anterior a la entrega',
            });
        }
    }

    const solicitud = await Solicitud.create({
        solicitante: req.usuarioId,
        objeto,
        tipo,
        fechaEntrega,
        fechaDevolucion,
        objetoOfrecido,
        mensaje,
        estado: 'pendiente',
    });

    return res.status(201).json({
        ok: true,
        mensaje: 'Solicitud enviada correctamente',
        solicitud,
    });
}

module.exports = {
    crearSolicitud,
};