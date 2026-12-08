import {pedir} from './api';

export function crearCalificacion(
  token: string,
  usuarioId: string,
  estrellas: number,
  comentario: string,
) {
  return pedir('/calificaciones', {
    token,
    method: 'POST',
    body: JSON.stringify({
      usuarioId,
      estrellas,
      comentario,
    }),
  });
}