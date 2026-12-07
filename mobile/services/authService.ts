import {API_BASE_URL} from '../config.ts';
import type {DatosRegistro} from '../screens/RegistroScreen';
import {pedir} from './api.ts';

export type Usuario = {
  id: string;
  nombre: string;
  correo: string;
  barrio: string;
  telefono?: string;
  foto?: string;
  promedioCalificacion?: number;
};

type RespuestaLogin = {
  token: string;
  usuario: Usuario;
};

// HU01 - Registro.
// La pantalla usa "nombreCompleto" y "contrasena"; la API espera "nombre" y "password".
export function registrarUsuario(datos: DatosRegistro) {
  return pedir<{mensaje: string; usuario: Usuario}>('/registro', {
    method: 'POST',
    body: JSON.stringify({
      nombre: datos.nombreCompleto,
      correo: datos.correo,
      barrio: datos.barrio,
      password: datos.contrasena,
    }),
  });
}

// HU02 - Inicio de sesión
export function iniciarSesion(correo: string, password: string) {
  return pedir<RespuestaLogin>('/login', {
    method: 'POST',
    body: JSON.stringify({correo, password}),
  });
}

export {API_BASE_URL};




