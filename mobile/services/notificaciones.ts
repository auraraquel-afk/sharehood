import {pedir} from './api.ts';

export type Aviso = {
  id: string;
  tipo: 'recordatorio' | 'atraso';
  objeto: {nombre: string; foto?: string | null; color: string};
  dueno: string;
  fechaDevolucion: string;
  rol: 'enviada' | 'recibida';
};

type UsuarioApi = string | {_id?: string; id?: string; nombre?: string};
type RecordatorioApi = {
  _id: string;
  solicitante?: UsuarioApi;
  objeto?: {
    _id?: string;
    nombre?: string;
    categoria?: string;
    fotos?: string[];
    propietario?: UsuarioApi;
  } | null;
  fechaDevolucion?: string;
};

const COLORES_CATEGORIA: Record<string, string> = {
  Herramientas: '#14B8A6',
  Hogar: '#0F766E',
  Camping: '#F59E0B',
  Libros: '#5EEAD4',
  Otros: '#2DD4BF',
};

function idDe(usuario?: UsuarioApi): string {
  if (!usuario) {
    return '';
  }
  return typeof usuario === 'string'
    ? usuario
    : String(usuario._id ?? usuario.id ?? '');
}

function nombreDe(usuario?: UsuarioApi): string {
  return typeof usuario === 'object' && usuario !== null
    ? usuario.nombre || 'Vecino'
    : 'Vecino';
}

export async function listarAvisos(
  token: string,
  usuarioId: string,
): Promise<Aviso[]> {
  const respuesta = await pedir<{solicitudes: RecordatorioApi[]}>(
    '/notificaciones/recordatorios',
    {token},
  );

  return (respuesta.solicitudes || [])
    .filter(item => item.objeto && item.fechaDevolucion)
    .map(item => {
      const objeto = item.objeto!;
      const fechaDevolucion = item.fechaDevolucion!;
      const fecha = new Date(fechaDevolucion);
      const limiteHoy = new Date();
      limiteHoy.setHours(0, 0, 0, 0);

      return {
        id: item._id,
        tipo: fecha < limiteHoy ? 'atraso' : 'recordatorio',
        objeto: {
          nombre: objeto.nombre || 'Objeto',
          foto: objeto.fotos?.[0],
          color: COLORES_CATEGORIA[objeto.categoria || 'Otros'] || COLORES_CATEGORIA.Otros,
        },
        dueno: nombreDe(objeto.propietario),
        fechaDevolucion,
        rol: idDe(item.solicitante) === usuarioId ? 'enviada' : 'recibida',
      };
    });
}
