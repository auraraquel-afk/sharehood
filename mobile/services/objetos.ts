import {pedir} from './api.ts';

export type EstadoObjeto = 'Disponible' | 'Prestado' | 'Intercambiado';

export type Objeto = {
  id: string;
  nombre: string;
  descripcion: string;
  categoria: string;
  tipo: 'Préstamo' | 'Trueque';
  fotos: string[];
  color: string;
  estado: EstadoObjeto;
  barrio: string;
  dueno: {id: string; nombre: string; foto?: string; promedioCalificacion?: number; totalCalificaciones?: number};
  creadoEn: string;
  esMio?: boolean;
};

export type DatosObjeto = {
  nombre: string;
  descripcion: string;
  categoria: string;
  tipo: 'Préstamo' | 'Trueque';
  fotos: string[];
  color: string;
};

export async function listarObjetos(token: string): Promise<Objeto[]> {
  const respuesta = await pedir<{objetos: ObjetoApi[]}>('/objetos/catalogo', {token});
  return respuesta.objetos.map(convertirObjeto);
}

export async function listarMisPublicaciones(token: string): Promise<Objeto[]> {
  const respuesta = await pedir<{objetos: ObjetoApi[]}>('/objetos/mis-publicaciones', {token});
  return respuesta.objetos.map(objeto => ({...convertirObjeto(objeto), esMio: true}));
}

export async function publicarObjeto(
  token: string,
  datos: DatosObjeto,
): Promise<Objeto> {
  const respuesta = await pedir<{objeto: ObjetoApi}>('/objetos', {
    token,
    method: 'POST',
    // La API valida los valores internos "prestamo" y "trueque".
    body: JSON.stringify({
      ...datos,
      tipo: datos.tipo === 'Trueque' ? 'trueque' : 'prestamo',
    }),
  });
  return {...convertirObjeto(respuesta.objeto), esMio: true};
}

export async function cambiarEstadoObjeto(
  token: string,
  id: string,
  estado: EstadoObjeto,
): Promise<Objeto> {
  const respuesta = await pedir<{objeto: ObjetoApi}>(`/objetos/${id}/estado`, {
    token,
    method: 'PATCH',
    body: JSON.stringify({estado: estado.toLowerCase()}),
  });
  return {...convertirObjeto(respuesta.objeto), esMio: true};
}

export async function eliminarObjeto(token: string, id: string): Promise<void> {
  await pedir(`/objetos/${id}`, {token, method: 'DELETE'});
}

// ---------------------------------------------------------------
// HU08 - Buscar y filtrar objetos
// Usa GET /api/objetos/busqueda?nombre=&categoria=&tipo=&barrio=
// ---------------------------------------------------------------

export type FiltrosBusqueda = {
  nombre?: string;
  categoria?: string; // 'Todos' = sin filtro
  tipo?: 'Todos' | 'Préstamo' | 'Trueque';
  barrio?: string;
};

// Así llega un objeto desde el backend (Mongo)
type ObjetoApi = {
  _id: string;
  nombre: string;
  descripcion?: string;
  categoria: string;
  tipo: 'prestamo' | 'trueque';
  estado?: 'disponible' | 'prestado' | 'intercambiado';
  fotos?: string[];
  disponible?: boolean;
  prestado?: boolean;
  createdAt?: string;
  propietario?: PropietarioApi | string;
};

type PropietarioApi = {
  _id: string;
  nombre?: string;
  barrio?: string;
  foto?: string;
  promedioCalificacion?: number;
  totalCalificaciones?: number;
};

const COLORES_CATEGORIA: Record<string, string> = {
  Herramientas: '#14B8A6',
  Hogar: '#0F766E',
  Camping: '#F59E0B',
  Libros: '#5EEAD4',
  Otros: '#2DD4BF',
};

// Convierte el formato del backend al formato que usan las pantallas
export function convertirObjeto(o: ObjetoApi): Objeto {
  const propietario: PropietarioApi =
    typeof o.propietario === 'object' && o.propietario !== null
      ? o.propietario
      : {_id: String(o.propietario ?? ''), nombre: 'Vecino', barrio: ''};

  const estado =
    o.estado ||
    (o.prestado ? 'prestado' : o.disponible === false ? 'intercambiado' : 'disponible');

  return {
    id: o._id,
    nombre: o.nombre,
    descripcion: o.descripcion ?? '',
    categoria: o.categoria,
    tipo: o.tipo === 'trueque' ? 'Trueque' : 'Préstamo',
    fotos: o.fotos ?? [],
    color: COLORES_CATEGORIA[o.categoria] ?? '#14B8A6',
    estado:
      estado === 'prestado'
        ? 'Prestado'
        : estado === 'intercambiado'
          ? 'Intercambiado'
          : 'Disponible',
    barrio: propietario.barrio ?? '',
    dueno: {
      id: propietario._id,
      nombre: propietario.nombre ?? 'Vecino',
      foto: propietario.foto,
      promedioCalificacion: propietario.promedioCalificacion,
      totalCalificaciones: propietario.totalCalificaciones,
    },
    creadoEn: o.createdAt ?? '',
  };
}

// Arma la URL solo con los filtros que tienen valor
export function armarConsulta(filtros: FiltrosBusqueda): string {
  const partes: string[] = [];
  const agregar = (clave: string, valor?: string) => {
    const limpio = valor?.trim();
    if (limpio) {
      partes.push(`${clave}=${encodeURIComponent(limpio)}`);
    }
  };

  agregar('nombre', filtros.nombre);
  if (filtros.categoria && filtros.categoria !== 'Todos') {
    agregar('categoria', filtros.categoria);
  }
  if (filtros.tipo && filtros.tipo !== 'Todos') {
    agregar('tipo', filtros.tipo === 'Trueque' ? 'trueque' : 'prestamo');
  }
  agregar('barrio', filtros.barrio);

  return partes.length ? `?${partes.join('&')}` : '';
}

export async function buscarObjetos(
  token: string,
  filtros: FiltrosBusqueda = {},
): Promise<Objeto[]> {
  const respuesta = await pedir<{objetos: ObjetoApi[]}>(
    `/objetos/busqueda${armarConsulta(filtros)}`,
    {token},
  );
  return respuesta.objetos.map(convertirObjeto);
}

