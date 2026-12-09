const Solicitud = require('../models/Solicitud');
const Objeto = require('../models/Objeto');
const Calificacion = require('../models/Calificacion');

const ID_VALIDO = /^[a-f\d]{24}$/i;

function normalizarTipo(valor) {
    if (typeof valor !== 'string') return '';
    return valor.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function populateObjeto(query) {
    return query
        .populate('solicitante', 'nombre barrio foto')
        .populate({
            path: 'objeto',
            populate: {path: 'propietario', select: 'nombre barrio foto promedioCalificacion'},
        });
}

// HU10 - Enviar solicitud. También admite objetoId para clientes anteriores.
async function crearSolicitud(req, res) {
    const objetoId = String(req.body.objeto || req.body.objetoId || '').trim();
    if (!ID_VALIDO.test(objetoId)) {
        return res.status(400).json({ok: false, mensaje: 'Selecciona un objeto válido.'});
    }

    const objeto = await Objeto.findById(objetoId);
    if (!objeto) {
        return res.status(404).json({ok: false, mensaje: 'El objeto ya no existe.'});
    }
    if (String(objeto.propietario) === String(req.usuarioId)) {
        return res.status(400).json({ok: false, mensaje: 'No puedes solicitar tu propio objeto.'});
    }
    if (!objeto.disponible) {
        return res.status(409).json({ok: false, mensaje: 'Este objeto ya no está disponible.'});
    }

    // Si un cliente antiguo no envía el tipo, se toma del objeto publicado.
    const tipo = normalizarTipo(req.body.tipo) || objeto.tipo;
    if (!['prestamo', 'trueque'].includes(tipo)) {
        return res.status(400).json({ok: false, mensaje: 'El tipo de solicitud no es válido.'});
    }
    if (tipo !== objeto.tipo) {
        return res.status(400).json({ok: false, mensaje: 'El tipo de solicitud no coincide con el objeto.'});
    }

    const pendiente = await Solicitud.findOne({
        solicitante: req.usuarioId,
        objeto: objetoId,
        estado: 'pendiente',
    });
    if (pendiente) {
        return res.status(409).json({ok: false, mensaje: 'Ya enviaste una solicitud para este objeto.'});
    }

    const solicitud = await Solicitud.create({
        solicitante: req.usuarioId,
        objeto: objetoId,
        tipo,
        fechaEntrega: req.body.fechaEntrega,
        fechaDevolucion: req.body.fechaDevolucion,
        objetoOfrecido: req.body.objetoOfrecido,
        mensaje: req.body.mensaje,
        estado: 'pendiente',
    });

    return res.status(201).json({
        ok: true,
        mensaje: 'Solicitud enviada correctamente',
        solicitud,
    });
}

async function obtenerSolicitudesRecibidas(usuarioId) {
    const idsPropios = await Objeto.find({propietario: usuarioId}).distinct('_id');
    if (!idsPropios.length) return [];

    return populateObjeto(Solicitud.find({objeto: {$in: idsPropios}}))
        .sort({createdAt: -1});
}

// HU11 - Solicitudes recibidas por el usuario autenticado.
async function solicitudesRecibidas(req, res) {
    const solicitudes = await obtenerSolicitudesRecibidas(req.usuarioId);
    return res.json({ok: true, total: solicitudes.length, solicitudes});
}

async function buscarSolicitudPropia(req, res) {
    const solicitud = await Solicitud.findById(req.params.id);
    if (!solicitud) {
        res.status(404).json({ok: false, mensaje: 'Solicitud no encontrada.'});
        return null;
    }

    const objeto = await Objeto.findById(solicitud.objeto);
    if (!objeto) {
        res.status(404).json({ok: false, mensaje: 'El objeto de la solicitud ya no existe.'});
        return null;
    }
    if (String(objeto.propietario) !== String(req.usuarioId)) {
        res.status(403).json({ok: false, mensaje: 'Solo el dueño del objeto puede responder.'});
        return null;
    }

    return {solicitud, objeto};
}

// HU11 - Aceptar solicitud.
async function aceptarSolicitud(req, res) {
    const datos = await buscarSolicitudPropia(req, res);
    if (!datos) return;
    const {solicitud, objeto} = datos;

    if (solicitud.estado !== 'pendiente') {
        return res.status(409).json({ok: false, mensaje: 'Esta solicitud ya fue respondida.'});
    }
    if (!objeto.disponible) {
        return res.status(409).json({ok: false, mensaje: 'El objeto ya no está disponible.'});
    }

    if (req.body.fechaDevolucion) {
        const fecha = new Date(req.body.fechaDevolucion);
        if (Number.isNaN(fecha.getTime())) {
            return res.status(400).json({ok: false, mensaje: 'La fecha de devolución no es válida.'});
        }
        solicitud.fechaDevolucion = fecha;
    }

    solicitud.estado = 'aceptada';
    await solicitud.save();

    objeto.disponible = false;
    objeto.prestado = solicitud.tipo === 'prestamo';
    objeto.estado = solicitud.tipo === 'prestamo' ? 'prestado' : 'intercambiado';
    await objeto.save();

    await Solicitud.updateMany(
        {objeto: objeto._id, estado: 'pendiente', _id: {$ne: solicitud._id}},
        {estado: 'rechazada'},
    );

    return res.json({ok: true, mensaje: 'Solicitud aceptada.'});
}

// HU11 - Rechazar solicitud.
async function rechazarSolicitud(req, res) {
    const datos = await buscarSolicitudPropia(req, res);
    if (!datos) return;
    const {solicitud} = datos;

    if (solicitud.estado !== 'pendiente') {
        return res.status(409).json({ok: false, mensaje: 'Esta solicitud ya fue respondida.'});
    }

    solicitud.estado = 'rechazada';
    await solicitud.save();
    return res.json({ok: true, mensaje: 'Solicitud rechazada.'});
}

// HU12 - Historial privado: solo solicitudes enviadas y recibidas por esta cuenta.
async function historialSolicitudes(req, res) {
    const idsPropios = await Objeto.find({propietario: req.usuarioId}).distinct('_id');
    const [enviadas, recibidas] = await Promise.all([
        populateObjeto(Solicitud.find({solicitante: req.usuarioId})).sort({createdAt: -1}),
        idsPropios.length
            ? populateObjeto(Solicitud.find({objeto: {$in: idsPropios}})).sort({createdAt: -1})
            : [],
    ]);

    const ids = [...enviadas, ...recibidas].map(s => s._id);
    const calificadas = ids.length
        ? await Calificacion.distinct('solicitud', {solicitud: {$in: ids}})
        : [];
    const calificadasSet = new Set(calificadas.map(String));
    const incluirEstadoCalificacion = solicitudes => solicitudes.map(s => {
        const datos = s.toObject();
        datos.calificada = calificadasSet.has(String(s._id));
        return datos;
    });

    return res.json({
        ok: true,
        enviadas: incluirEstadoCalificacion(enviadas),
        recibidas: incluirEstadoCalificacion(recibidas),
    });
}

// HU12 - Marcar como devuelto; el dueño confirma la devolución del préstamo.
async function marcarDevuelto(req, res) {
    const datos = await buscarSolicitudPropia(req, res);
    if (!datos) return;
    const {solicitud, objeto} = datos;

    if (solicitud.estado !== 'aceptada' || solicitud.tipo !== 'prestamo') {
        return res.status(409).json({ok: false, mensaje: 'Solo se puede devolver un préstamo aceptado.'});
    }

    solicitud.estado = 'devuelto';
    await solicitud.save();

    objeto.disponible = true;
    objeto.prestado = false;
    objeto.estado = 'disponible';
    await objeto.save();

    return res.json({ok: true, mensaje: 'Objeto marcado como devuelto.'});
}

module.exports = {
    crearSolicitud,
    solicitudesRecibidas,
    aceptarSolicitud,
    rechazarSolicitud,
    historialSolicitudes,
    marcarDevuelto,
};
