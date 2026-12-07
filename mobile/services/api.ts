import {API_BASE_URL} from '../config.ts';

type Opciones = RequestInit & {token?: string};

// Petición a la API con token opcional y mensajes de error claros
export async function pedir<T>(
  ruta: string,
  opciones: Opciones = {},
): Promise<T> {
  const {token, headers, ...resto} = opciones;

  let respuesta: Response;

  try {
    respuesta = await fetch(`${API_BASE_URL}${ruta}`, {
      ...resto,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? {Authorization: `Bearer ${token}`} : {}),
        ...(headers || {}),
      },
    });
  } catch {
    // fetch solo falla así cuando no hay red o el servidor está apagado (RNF10)
    throw new Error(
      'No hay conexión con el servidor. Revisa tu internet e inténtalo de nuevo.',
    );
  }

  const resultado = await respuesta
    .json()
    .catch(() => ({} as {mensaje?: string}));

  if (!respuesta.ok) {
    throw new Error(
      (resultado as {mensaje?: string}).mensaje ||
        'Ocurrió un error, inténtalo de nuevo.',
    );
  }

  return resultado as T;
}
