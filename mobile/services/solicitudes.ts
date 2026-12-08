import {pedir} from './api.ts';

export type EstadoSolicitud =
  | 'Pendiente'
  | 'Aceptada'
  | 'Rechazada'
  | 'Devuelto';

export type ObjetoDeSolicitud = {
  id: string;
  nombre: string;
  foto?: string;
  color: string;
};

export type Solicitud = {
  id: string;
  rol: 'enviada' | 'recibida';
  tipo: 'Préstamo' | 'Trueque';
  estado: EstadoSolicitud;
  fecha: string;
  objeto: ObjetoDeSolicitud;
  vecino: string;
  telefono?: string;
  publicacionId: string | null;
  fechaDevolucion: string | null;
};

export type Historial = {
  enviadas: Solicitud[];
  recibidas: Solicitud[];
};

export function listarSolicitudes(
  token: string,
): Promise<Historial> {
  return pedir<Historial>(
    '/solicitudes/historial',
    {token},
  );
}
export function enviarSolicitud(
  token: string,
  objetoId: string,
  tipo: 'prestamo' | 'trueque' = 'prestamo',
): Promise<{solicitud: Solicitud}> {
  return pedir<{solicitud: Solicitud}>(
    '/solicitudes',
    {
      token,
      method: 'POST',
      body: JSON.stringify({
        objeto: objetoId,
        tipo,
      }),
    },
  );
}

export function responderSolicitud(
  token: string,
  id: string,
  estado: Exclude<EstadoSolicitud, 'Pendiente'>,
  fechaDevolucion?: string,
): Promise<{estado: string}> {

  const accion =
    estado === 'Aceptada'
      ? 'aceptar'
      : 'rechazar';

  return pedir<{estado: string}>(
    `/solicitudes/${id}/${accion}`,
    {
      token,
      method: 'PUT',
      body: JSON.stringify({
        fechaDevolucion,
      }),
    },
  );
}