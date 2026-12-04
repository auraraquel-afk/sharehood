const Solicitud = require('../models/Solicitud');
const Objeto = require('../models/Objeto');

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

// HU11 - Ver solicitudes recibidas
// GET /api/solicitudes

async function solicitudesRecibidas(req, res) {

    const solicitudes = await Solicitud.find()
        .populate('solicitante')
        .populate('objeto');

    return res.json({
        ok: true,
        total: solicitudes.length,
        solicitudes,
    });
}

// HU11 - Aceptar solicitud
// PUT /api/solicitudes/:id/aceptar

async function aceptarSolicitud(req, res) {

    const solicitud = await Solicitud.findById(req.params.id);

    if (!solicitud) {
        return res.status(404).json({
            ok: false,
            mensaje: 'Solicitud no encontrada',
        });
    }

    solicitud.estado = 'aceptada';

    await solicitud.save();

    await Objeto.findByIdAndUpdate(
        solicitud.objeto,
        {
            disponible: false,
        }
    );

    await Solicitud.updateMany(
        {
            objeto: solicitud.objeto,
            estado: 'pendiente',
            _id: { $ne: solicitud._id },
        },
        {
            estado: 'rechazada',
        }
    );

    return res.json({
        ok: true,
        mensaje: 'Solicitud aceptada',
    });
}

// HU11 - Rechazar solicitud
// PUT /api/solicitudes/:id/rechazar

async function rechazarSolicitud(req, res) {

    const solicitud = await Solicitud.findById(req.params.id);

    if (!solicitud) {
        return res.status(404).json({
            ok: false,
            mensaje: 'Solicitud no encontrada',
        });
    }

    solicitud.estado = 'rechazada';

    await solicitud.save();

    return res.json({
        ok: true,
        mensaje: 'Solicitud rechazada',
    });
}

// HU12 - Historial de solicitudes
// GET /api/solicitudes/historial

async function historialSolicitudes(req, res) {

    const enviadas = await Solicitud.find({
        solicitante: req.usuarioId,
    })
        .populate('objeto');

    const recibidas = await Solicitud.find()
        .populate('solicitante')
        .populate('objeto');

    return res.json({
        ok: true,
        enviadas,
        recibidas,
    });
}

// HU12 - Marcar devolución
// PUT /api/solicitudes/:id/devolver

async function marcarDevuelto(req, res) {

    const solicitud = await Solicitud.findById(req.params.id);

    if (!solicitud) {
        return res.status(404).json({
            ok: false,
            mensaje: 'Solicitud no encontrada',
        });
    }

    solicitud.estado = 'devuelto';

    await solicitud.save();

    await Objeto.findByIdAndUpdate(
        solicitud.objeto,
        {
            disponible: true,
            prestado: false,
        }
    );

    return res.json({
        ok: true,
        mensaje: 'Objeto marcado como devuelto',
    });
}
module.exports = { crearSolicitud, solicitudesRecibidas, aceptarSolicitud, rechazarSolicitud,  historialSolicitudes, marcarDevuelto,};