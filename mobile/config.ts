// Dirección de la API en un solo lugar.
// - Celular con Expo Go en la misma red Wi-Fi: se toma la IP del computador
//   automáticamente desde la dirección del servidor de Metro (hostUri).
// - Emulador Android: 10.0.2.2 apunta al computador.
// - Simulador iOS o web: localhost.
// - Si algo falla, se puede forzar la IP manualmente abajo.
import Constants from 'expo-constants';
import {Platform} from 'react-native';

const IP_MANUAL = '10.0.0.220';

function calcularBase() {
  // Cuando la app corre en un celular real con Metro, hostUri trae "IP:8081"
  const host = Constants.expoConfig?.hostUri?.split(':')[0];

  if (host && host !== 'localhost' && host !== '127.0.0.1') {
    return `http://${host}:3000/api`;
  }

  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000/api';
  }

  return `http://${IP_MANUAL}:3000/api`;
}

export const API_BASE_URL = calcularBase();


