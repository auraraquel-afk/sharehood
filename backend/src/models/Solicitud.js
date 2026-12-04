const mongoose = require('mongoose');

// HU10 - Solicitudes de préstamo o trueque

const solicitudSchema = new mongoose.Schema(
{
    solicitante: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true,
    },

    objeto: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Objeto',
        required: true,
    },

    tipo: {
        type: String,
        enum: ['prestamo', 'trueque'],
        required: true,
    },

    fechaEntrega: {
        type: Date,
    },

    fechaDevolucion: {
        type: Date,
    },

    objetoOfrecido: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Objeto',
    },

    mensaje: {
        type: String,
        default: '',
    },

    estado: {
        type: String,
        default: 'pendiente',
    },
},
{
    timestamps: true,
}
);

module.exports = mongoose.model(
    'Solicitud',
    solicitudSchema
);