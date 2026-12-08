import {API_BASE_URL} from '../config';

export type NotificacionItem = {
  id: string;
  titulo: string;
  mensaje: string;
  solicitudId?: string;
  leida: boolean;
  fecha?: string;
};

type RespuestaNotificaciones =
  | NotificacionItem[]
  | {
      notificaciones?: Array<Record<string, unknown>>;
      data?: Array<Record<string, unknown>>;
      items?: Array<Record<string, unknown>>;
    };

function normalizarNotificacion(
  raw: Record<string, unknown>,
  indice: number,
): NotificacionItem {
  const id = String(raw.id ?? raw._id ?? indice + 1);
  const titulo = String(
    raw.titulo ?? raw.asunto ?? 'Actualización de solicitud',
  );
  const mensaje = String(
    raw.mensaje ?? raw.descripcion ?? raw.detalle ?? 'Tienes una novedad.',
  );

  const solBruta = raw.solicitudId ?? raw.solicitud;
  const solicitudId =
    typeof solBruta === 'object' && solBruta !== null
      ? String(
          (solBruta as Record<string, unknown>).id ??
            (solBruta as Record<string, unknown>)._id ??
            '',
        )
      : solBruta !== undefined && solBruta !== null
        ? String(solBruta)
        : undefined;

  const leida = Boolean(raw.leida ?? raw.visto ?? false);
  const fechaBruta = raw.fecha ?? raw.createdAt ?? raw.creadoEn;
  const fecha = typeof fechaBruta === 'string' ? fechaBruta : undefined;

  return {
    id,
    titulo,
    mensaje,
    solicitudId: solicitudId || undefined,
    leida,
    fecha,
  };
}

export async function obtenerNotificaciones(
  usuarioId?: string,
  token?: string,
): Promise<NotificacionItem[]> {
  const query = usuarioId ? `?usuarioId=${encodeURIComponent(usuarioId)}` : '';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
  };

  let respuesta: Response;

  try {
    respuesta = await fetch(`${API_BASE_URL}/api/notificaciones${query}`, {
      method: 'GET',
      headers,
    });

    if (respuesta.status === 404) {
      respuesta = await fetch(`${API_BASE_URL}/notificaciones${query}`, {
        method: 'GET',
        headers,
      });
    }
  } catch {
    throw new Error(
      'No se pudo conectar con el servidor para cargar notificaciones.',
    );
  }

  const cuerpo = (await respuesta.json().catch(() => ({}))) as RespuestaNotificaciones & {
    mensaje?: string;
  };

  if (!respuesta.ok) {
    throw new Error(cuerpo.mensaje || 'No fue posible cargar las notificaciones.');
  }

  const listaBruta = Array.isArray(cuerpo)
    ? cuerpo
    : Array.isArray(cuerpo.notificaciones)
      ? cuerpo.notificaciones
      : Array.isArray(cuerpo.data)
        ? cuerpo.data
        : Array.isArray(cuerpo.items)
          ? cuerpo.items
          : [];

  return listaBruta.map((item, idx) =>
    normalizarNotificacion(item as Record<string, unknown>, idx),
  );
}

export async function marcarNotificacionLeida(
  notificacionId: string,
  token?: string,
): Promise<void> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
  };

  try {
    const res = await fetch(
      `${API_BASE_URL}/api/notificaciones/${notificacionId}/leer`,
      {
        method: 'PATCH',
        headers,
      },
    );

    if (res.status === 404) {
      await fetch(`${API_BASE_URL}/notificaciones/${notificacionId}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({leida: true}),
      });
    }
  } catch {
    // Si el endpoint de lectura no está disponible aún, se marca localmente en UI
  }
}