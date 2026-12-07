import {pedir} from './api.ts';

export type Aviso = {
  id: string;
  tipo: 'recordatorio' | 'atraso';
  objeto: {nombre: string; foto?: string | null; color: string};
  dueno: string;
  fechaDevolucion: string;
  rol: 'enviada' | 'recibida';
};

export async function listarAvisos(token: string): Promise<Aviso[]> {
  const respuesta = await pedir<{avisos: Aviso[]}>('/notificaciones', {token});
  return respuesta.avisos;
}
