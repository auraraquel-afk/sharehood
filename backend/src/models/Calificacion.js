const mongoose = require('mongoose');

// HU13 - Calificar usuario

const calificacionSchema = new mongoose.Schema(
{
    calificador: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true,
    },

    usuarioCalificado: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true,
    },

    solicitud: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Solicitud',
        required: true,
        unique: true,
    },

    estrellas: {
        type: Number,
        min: 1,
        max: 5,
        required: true,
    },

    comentario: {
        type: String,
        default: '',
    },
},
{
    timestamps: true,
}
);

module.exports = mongoose.model(
    'Calificacion',
    calificacionSchema
);