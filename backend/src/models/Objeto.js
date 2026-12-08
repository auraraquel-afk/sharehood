const mongoose = require('mongoose');

// HU04 - Publicar un objeto

const objetoSchema = new mongoose.Schema(
{
    nombre: {
        type: String,
        required: true,
        trim: true,
    },

    descripcion: {
        type: String,
        default: '',
        trim: true,
    },

    categoria: {
        type: String,
        required: true,
        trim: true,
    },

    tipo: {
        type: String,
        required: true,
        enum: ['prestamo', 'trueque'],
    },

    fotos: {
        type: [String],
        default: [],
    },

    disponible: {
        type: Boolean,
        default: true,
    },

     // HU05 - Permite saber si el objeto está prestado
    prestado: {
        type: Boolean,
        default: false,
    },

    estado: {
        type: String,
        enum: ['disponible', 'prestado', 'intercambiado'],
        default: 'disponible',
    },

    propietario: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Usuario',
        required: true,
    },
},
{
    timestamps: true,
}
);

module.exports = mongoose.model('Objeto', objetoSchema);
