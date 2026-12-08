import {API_BASE_URL} from '../config';

export type DatosSolicitud = {
  objetoId: string;
  tipo: 'Préstamo' | 'Trueque';
  fechaEntrega?: string;
  fechaDevolucion?: string;
  objetoOfrecidoId?: string;
  mensaje?: string;
};

export type RespuestaSolicitud = {
  mensaje: string;
  solicitud?: unknown;
};

function parsearFechaISO(fecha: string): Date | null {
  const limpia = fecha.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(limpia)) {
    return null;
  }
  const [anio, mes, dia] = limpia.split('-').map(Number);
  const date = new Date(anio, mes - 1, dia);
  if (
    date.getFullYear() !== anio ||
    date.getMonth() !== mes - 1 ||
    date.getDate() !== dia
  ) {
    return null;
  }
  return date;
}

export function validarDatosSolicitud(datos: DatosSolicitud): string | null {
  if (datos.tipo === 'Préstamo') {
    if (!datos.fechaEntrega || !datos.fechaDevolucion) {
      return 'Debes ingresar la fecha de entrega y la fecha de devolución.';
    }

    const entrega = parsearFechaISO(datos.fechaEntrega);
    const devolucion = parsearFechaISO(datos.fechaDevolucion);

    if (!entrega || !devolucion) {
      return 'Usa el formato AAAA-MM-DD para las fechas (ejemplo: 2026-12-15).';
    }

    if (devolucion.getTime() < entrega.getTime()) {
      return 'La fecha de devolución no puede ser anterior a la fecha de entrega.';
    }
  }

  if (datos.tipo === 'Trueque') {
    if (!datos.objetoOfrecidoId || !datos.objetoOfrecidoId.trim()) {
      return 'Debes seleccionar uno de tus objetos disponibles para ofrecer en trueque.';
    }
  }

  return null;
}

export async function enviarSolicitud(
  datos: DatosSolicitud,
  token?: string,
): Promise<RespuestaSolicitud> {
  const errorValidacion = validarDatosSolicitud(datos);
  if (errorValidacion) {
    throw new Error(errorValidacion);
  }

  const payload = {
    objetoId: datos.objetoId,
    tipo: datos.tipo,
    ...(datos.tipo === 'Préstamo'
      ? {
          fechaEntrega: datos.fechaEntrega?.trim(),
          fechaDevolucion: datos.fechaDevolucion?.trim(),
        }
      : {
          objetoOfrecidoId: datos.objetoOfrecidoId,
        }),
    ...(datos.mensaje && datos.mensaje.trim().length > 0
      ? {mensaje: datos.mensaje.trim()}
      : {}),
  };

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? {Authorization: `Bearer ${token}`} : {}),
  };

  let respuesta: Response;

  try {
    respuesta = await fetch(`${API_BASE_URL}/api/solicitudes`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    if (respuesta.status === 404) {
      respuesta = await fetch(`${API_BASE_URL}/solicitudes`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
    }
  } catch {
    throw new Error(
      'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.',
    );
  }

  const cuerpo = (await respuesta.json().catch(() => ({}))) as {
    mensaje?: string;
    error?: string;
    solicitud?: unknown;
  };

  if (!respuesta.ok) {
    throw new Error(
      cuerpo.mensaje ||
        cuerpo.error ||
        'No fue posible enviar la solicitud.',
    );
  }

  return {
    mensaje: cuerpo.mensaje || 'Solicitud enviada en estado pendiente.',
    solicitud: cuerpo.solicitud,
  };
}