import {API_BASE_URL} from '../config';

export type EstadoObjeto = 'disponible' | 'prestado';

export type Objeto = {
  id: string;
  nombre: string;
  lugar: string;
  categoria: string;
  tipo: 'Préstamo' | 'Trueque';
  color: string;
  duenoId: string;
  estado: EstadoObjeto;
};

export type DatosEditarObjeto = {
  nombre: string;
  lugar: string;
  categoria: string;
  tipo: 'Préstamo' | 'Trueque';
};

async function pedirObjeto<T>(ruta: string, opciones: RequestInit): Promise<T> {
  let respuesta: Response;

  try {
    respuesta = await fetch(`${API_BASE_URL}${ruta}`, {
      ...opciones,
      headers: {
        'Content-Type': 'application/json',
        ...(opciones.headers || {}),
      },
    });
  } catch {
    throw new Error(
      'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.',
    );
  }

  const resultado = await respuesta.json().catch(() => ({}));

  if (!respuesta.ok) {
    throw new Error(resultado.mensaje || 'Ocurrió un error al procesar el objeto.');
  }

  return resultado as T;
}

// HU05 - Editar información de un objeto del dueño
export function editarObjeto(
  objetoId: string,
  datos: DatosEditarObjeto,
  token?: string,
) {
  return pedirObjeto<{mensaje: string; objeto?: Objeto}>(`/objetos/${objetoId}`, {
    method: 'PUT',
    headers: token ? {Authorization: `Bearer ${token}`} : {},
    body: JSON.stringify(datos),
  });
}

// HU05 - Eliminar un objeto del dueño (solo si no está prestado)
export function eliminarObjeto(objetoId: string, token?: string) {
  return pedirObjeto<{mensaje: string}>(`/objetos/${objetoId}`, {
    method: 'DELETE',
    headers: token ? {Authorization: `Bearer ${token}`} : {},
  });
}