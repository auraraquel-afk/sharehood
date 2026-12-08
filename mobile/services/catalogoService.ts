import {API_BASE_URL} from '../config';

export type TipoIntercambio = 'Préstamo' | 'Trueque';

export type ObjetoCatalogo = {
  id: string;
  nombre: string;
  barrio: string;
  categoria: string;
  tipo: TipoIntercambio;
  estado: string;
  duenoId: string;
  fotoUrl?: string;
  color: string;
};

type RespuestaCatalogo =
  | ObjetoCatalogo[]
  | {
      objetos?: Array<Record<string, unknown>>;
      data?: Array<Record<string, unknown>>;
      items?: Array<Record<string, unknown>>;
    };

const COLORES_TARJETA = ['#14B8A6', '#0F766E', '#F59E0B', '#5EEAD4'];

function normalizarTipo(valor: unknown): TipoIntercambio {
  if (typeof valor === 'string' && valor.toLowerCase().includes('trueque')) {
    return 'Trueque';
  }
  return 'Préstamo';
}

function normalizarObjeto(raw: Record<string, unknown>, indice: number): ObjetoCatalogo {
  const id = String(raw.id ?? raw._id ?? indice + 1);
  const nombre = String(raw.nombre ?? raw.titulo ?? 'Objeto sin nombre');

  const propietario = raw.propietario as Record<string, unknown> | string | undefined;
  const barrioPropietario =
    typeof propietario === 'object' && propietario !== null
      ? propietario.barrio
      : undefined;
  const barrioBruto =
    raw.barrio ?? barrioPropietario ?? raw.ubicacion ?? raw.lugar ?? 'Barrio por confirmar';
  const barrio = String(barrioBruto);

  const categoria = String(raw.categoria ?? 'General');
  const tipo = normalizarTipo(raw.tipo ?? raw.modalidad);
  const estado = String(
    raw.estado ?? (raw.prestado ? 'Prestado' : raw.disponible === false ? 'Prestado' : 'Disponible'),
  );

  const duenoBruto =
    raw.duenoId ?? raw.propietarioId ?? raw.propietario ?? raw.usuarioId ?? raw.creadoPor ?? '';
  const duenoId =
    typeof duenoBruto === 'object' && duenoBruto !== null
      ? String((duenoBruto as Record<string, unknown>).id ?? (duenoBruto as Record<string, unknown>)._id ?? '')
      : String(duenoBruto);

  const fotos = raw.fotos;
  const fotoBruta =
    raw.foto ?? raw.fotoUrl ?? raw.imagen ?? raw.imagenUrl ??
    (Array.isArray(fotos) ? fotos[0] : undefined);
  const fotoUrl =
    typeof fotoBruta === 'string' && fotoBruta.trim().length > 0
      ? fotoBruta.trim()
      : undefined;

  const color =
    typeof raw.color === 'string' && raw.color.trim().length > 0
      ? raw.color
      : COLORES_TARJETA[indice % COLORES_TARJETA.length];

  return {
    id,
    nombre,
    barrio,
    categoria,
    tipo,
    estado,
    duenoId,
    fotoUrl,
    color,
  };
}

export async function obtenerCatalogoDisponible(
  usuarioActualId?: string,
  token?: string,
): Promise<ObjetoCatalogo[]> {
  let respuesta: Response;

  try {
    respuesta = await fetch(`${API_BASE_URL}/objetos/catalogo`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
      },
    });
  } catch {
    throw new Error(
      'No se pudo conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.',
    );
  }

  const cuerpo = (await respuesta.json().catch(() => ({}))) as RespuestaCatalogo & {
    mensaje?: string;
  };

  if (!respuesta.ok) {
    throw new Error(cuerpo.mensaje || 'No fue posible cargar el catálogo.');
  }

  const listaBruta = Array.isArray(cuerpo)
    ? cuerpo
    : Array.isArray(cuerpo.objetos)
      ? cuerpo.objetos
      : Array.isArray(cuerpo.data)
        ? cuerpo.data
        : Array.isArray(cuerpo.items)
          ? cuerpo.items
          : [];

  return listaBruta
    .map((item, idx) => normalizarObjeto(item as Record<string, unknown>, idx))
    .filter(obj => {
      const estaDisponible = obj.estado.trim().toLowerCase() === 'disponible';
      const noEsMio = !usuarioActualId || obj.duenoId !== String(usuarioActualId);
      return estaDisponible && noEsMio;
    });
}
