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
  publicacionId: string | null;
  fechaDevolucion: string | null;
  usuarioCalificadoId: string;
  calificada: boolean;
};

export type Historial = {
  enviadas: Solicitud[];
  recibidas: Solicitud[];
};

type UsuarioApi = string | {_id?: string; id?: string; nombre?: string};
type ObjetoApi = {
  _id?: string;
  id?: string;
  nombre?: string;
  categoria?: string;
  fotos?: string[];
  propietario?: UsuarioApi;
};
type SolicitudApi = {
  _id?: string;
  id?: string;
  solicitante?: UsuarioApi;
  objeto?: string | ObjetoApi;
  tipo?: string;
  estado?: string;
  createdAt?: string;
  fechaEntrega?: string;
  fechaDevolucion?: string | null;
  calificada?: boolean;
};

const COLORES_CATEGORIA: Record<string, string> = {
  Herramientas: '#14B8A6',
  Hogar: '#0F766E',
  Camping: '#F59E0B',
  Libros: '#5EEAD4',
  Otros: '#2DD4BF',
};

function idDe(valor?: UsuarioApi | ObjetoApi | string | null): string {
  if (!valor) {
    return '';
  }
  if (typeof valor === 'string') {
    return valor;
  }
  return String(valor._id ?? valor.id ?? '');
}

function nombreDe(valor?: UsuarioApi): string {
  return typeof valor === 'object' && valor !== null
    ? valor.nombre || 'Vecino'
    : 'Vecino';
}

function convertirSolicitud(
  raw: SolicitudApi,
  rol: Solicitud['rol'],
): Solicitud {
  const objeto = typeof raw.objeto === 'object' && raw.objeto !== null
    ? raw.objeto
    : null;
  const objetoId = objeto ? idDe(objeto) : idDe(raw.objeto);
  const propietario = objeto?.propietario;
  const estado = (raw.estado || '').toLowerCase();
  const categoria = objeto?.categoria || 'Otros';

  return {
    id: String(raw._id ?? raw.id ?? ''),
    rol,
    tipo: (raw.tipo || '').toLowerCase().includes('trueque')
      ? 'Trueque'
      : 'Préstamo',
    estado: estado === 'aceptada'
      ? 'Aceptada'
      : estado === 'rechazada'
        ? 'Rechazada'
        : estado === 'devuelto'
          ? 'Devuelto'
          : 'Pendiente',
    fecha: raw.createdAt || raw.fechaEntrega || new Date().toISOString(),
    objeto: {
      id: objetoId,
      nombre: objeto?.nombre || 'Objeto no disponible',
      foto: objeto?.fotos?.[0],
      color: COLORES_CATEGORIA[categoria] || COLORES_CATEGORIA.Otros,
    },
    vecino: rol === 'enviada'
      ? nombreDe(propietario)
      : nombreDe(raw.solicitante),
    publicacionId: objetoId || null,
    fechaDevolucion: raw.fechaDevolucion || null,
    usuarioCalificadoId: idDe(propietario),
    calificada: Boolean(raw.calificada),
  };
}

export async function calificarUsuario(
  token: string,
  solicitudId: string,
  usuarioCalificado: string,
  estrellas: number,
  comentario: string,
): Promise<void> {
  await pedir('/calificaciones', {
    token,
    method: 'POST',
    body: JSON.stringify({solicitudId, usuarioCalificado, estrellas, comentario}),
  });
}

export async function listarSolicitudes(token: string): Promise<Historial> {
  const respuesta = await pedir<{
    enviadas: SolicitudApi[];
    recibidas: SolicitudApi[];
  }>('/solicitudes/historial', {token});

  return {
    enviadas: (respuesta.enviadas || []).map(s => convertirSolicitud(s, 'enviada')),
    recibidas: (respuesta.recibidas || []).map(s => convertirSolicitud(s, 'recibida')),
  };
}

export async function enviarSolicitud(
  token: string,
  objetoId: string,
  tipoObjeto: 'Préstamo' | 'Trueque',
): Promise<void> {
  await pedir('/solicitudes', {
    token,
    method: 'POST',
    body: JSON.stringify({
      objeto: objetoId,
      objetoId,
      tipo: tipoObjeto === 'Trueque' ? 'trueque' : 'prestamo',
    }),
  });
}

export async function responderSolicitud(
  token: string,
  id: string,
  estado: Exclude<EstadoSolicitud, 'Pendiente'>,
  fechaDevolucion?: string,
): Promise<void> {
  const ruta = estado === 'Aceptada'
    ? `/solicitudes/${id}/aceptar`
    : estado === 'Rechazada'
      ? `/solicitudes/${id}/rechazar`
      : `/solicitudes/${id}/devolver`;

  await pedir(ruta, {
    token,
    method: 'PUT',
    body: JSON.stringify({fechaDevolucion}),
  });
}
