import {API_BASE_URL} from '../config';

export type DatosObjeto = {
  nombre: string;
  descripcion: string;
  categoria: string;
  tipo: string;
};

export async function publicarObjeto(
  datos: DatosObjeto,
  token?: string,
) {
  const respuesta = await fetch(
    `${API_BASE_URL}/objetos`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: token
          ? `Bearer ${token}`
          : '',
      },
      body: JSON.stringify(datos),
    },
  );

  const resultado = await respuesta.json();

  if (!respuesta.ok) {
    throw new Error(
      resultado.mensaje ||
      'Error al publicar objeto',
    );
  }

  return resultado;
}