import {pedir} from './api';

export type ResumenCalificaciones = {
  nombre: string;
  promedioCalificacion: number;
  totalCalificaciones: number;
};

export async function obtenerResumenCalificaciones(
  usuarioId: string,
): Promise<ResumenCalificaciones> {
  const respuesta = await pedir<{usuario: ResumenCalificaciones & {id: string}}>(
    `/calificaciones/usuario/${usuarioId}/resumen`,
  );
  return respuesta.usuario;
}
