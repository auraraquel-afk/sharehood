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
  dueno: {id: string; nombre: string; foto?: string; promedioCalificacion?: number};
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
  const respuesta = await pedir<{objetos: Objeto[]}>('/objetos', {token});
  return respuesta.objetos;
}

export async function publicarObjeto(
  token: string,
  datos: DatosObjeto,
): Promise<Objeto> {
  const respuesta = await pedir<{objeto: Objeto}>('/objetos', {
    token,
    method: 'POST',
    body: JSON.stringify(datos),
  });
  return respuesta.objeto;
}

export async function cambiarEstadoObjeto(
  token: string,
  id: string,
  estado: EstadoObjeto,
): Promise<Objeto> {
  const respuesta = await pedir<{objeto: Objeto}>(`/objetos/${id}/estado`, {
    token,
    method: 'PATCH',
    body: JSON.stringify({estado}),
  });
  return respuesta.objeto;
}

export async function eliminarObjeto(token: string, id: string): Promise<void> {
  await pedir(`/objetos/${id}`, {token, method: 'DELETE'});
}
