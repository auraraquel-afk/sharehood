const mongoose = require('mongoose');

// HU14 - Notificaciones

const notificacionSchema = new mongoose.Schema(
{
    usuario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true,
    },

    titulo: {
        type: String,
        required: true,
    },

    mensaje: {
        type: String,
        required: true,
    },

    solicitud: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Solicitud',
    },

    leida: {
        type: Boolean,
        default: false,
    },
},
{
    timestamps: true,
}
);

module.exports = mongoose.model(
    'Notificacion',
    notificacionSchema
);