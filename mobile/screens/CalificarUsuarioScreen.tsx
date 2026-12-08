import React, {useState} from 'react';
import {
  Alert,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {crearCalificacion} from '../services/calificaciones';
import {obtenerSesion} from '../services/sesion';
export default function CalificarUsuarioScreen() {
  const [estrellas, setEstrellas] = useState(0);
  const [comentario, setComentario] = useState('');

  const enviarCalificacion = async () => {

  if (estrellas < 1) {
    Alert.alert(
      'Calificación requerida',
      'Selecciona una cantidad de estrellas',
    );
    return;
  }

  const sesion = await obtenerSesion();

  if (!sesion) {
    Alert.alert(
      'Error',
      'Debes iniciar sesión',
    );
    return;
  }

  try {

    await crearCalificacion(
      sesion.token,
      'usuario-demo',
      estrellas,
      comentario,
    );

    Alert.alert(
  'Calificación enviada',
  `${estrellas} estrellas registradas`,
);


    setComentario('');
    setEstrellas(0);

  } catch (error) {

    Alert.alert(
      'Error',
      error instanceof Error
        ? error.message
        : 'No fue posible registrar la calificación',
    );

  }
};

  return (
    <View style={styles.container}>
      <Text style={styles.titulo}>
        Calificar usuario
      </Text>

      <View style={styles.estrellas}>
        {[1, 2, 3, 4, 5].map(numero => (
          <Pressable
            key={numero}
            onPress={() => setEstrellas(numero)}>
            <Text
              style={[
                styles.estrella,
                numero <= estrellas &&
                  styles.activa,
              ]}>
              ★
            </Text>
          </Pressable>
        ))}
      </View>

      <TextInput
        style={styles.input}
        placeholder="Comentario (opcional)"
        multiline
        value={comentario}
        onChangeText={setComentario}
      />

      <Pressable
        style={styles.boton}
        onPress={enviarCalificacion}>
        <Text style={styles.botonTexto}>
          Enviar calificación
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },

  titulo: {
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 20,
  },

  estrellas: {
    flexDirection: 'row',
    marginBottom: 20,
  },

  estrella: {
    fontSize: 40,
    color: '#D1D5DB',
    marginRight: 8,
  },

  activa: {
    color: '#F59E0B',
  },

  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    minHeight: 100,
    padding: 12,
    textAlignVertical: 'top',
  },

  boton: {
    backgroundColor: '#0F776F',
    marginTop: 20,
    padding: 14,
    borderRadius: 10,
  },

  botonTexto: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontWeight: '700',
  },
});