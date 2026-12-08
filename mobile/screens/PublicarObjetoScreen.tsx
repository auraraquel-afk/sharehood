import React, {useState} from 'react';

import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ActivityIndicator,
} from 'react-native';

import {publicarObjeto} from '../services/objetoService';
import {obtenerSesion} from '../services/sesion';

export default function PublicarObjetoScreen() {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoria, setCategoria] = useState('');
  const [tipo, setTipo] = useState('');
  const [cargando, setCargando] = useState(false);

  const manejarPublicacion = async () => {
    if (!nombre.trim()) {
      Alert.alert(
        'Validación',
        'El nombre es obligatorio',
      );
      return;
    }

    if (!categoria.trim()) {
      Alert.alert(
        'Validación',
        'La categoría es obligatoria',
      );
      return;
    }

    if (!tipo.trim()) {
      Alert.alert(
        'Validación',
        'Debe seleccionar un tipo',
      );
      return;
    }

    try {
      setCargando(true);

      const sesion = await obtenerSesion();

      if (!sesion) {
        Alert.alert(
          'Error',
          'Debes iniciar sesión',
        );
        return;
      }

      await publicarObjeto(
        {
          nombre,
          descripcion,
          categoria,
          tipo,
        },
        sesion.token,
      );

      Alert.alert(
        'Publicación exitosa',
        'El objeto fue publicado correctamente',
      );

      setNombre('');
      setDescripcion('');
      setCategoria('');
      setTipo('');
    } catch (error) {
      Alert.alert(
        'Error',
        error instanceof Error
          ? error.message
          : 'Error al publicar',
      );
    } finally {
      setCargando(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Text style={styles.titulo}>
        Publicar Objeto
      </Text>

      <TextInput
        style={styles.input}
        placeholder="Nombre del objeto"
        value={nombre}
        onChangeText={setNombre}
      />

      <TextInput
        style={[styles.input, styles.descripcion]}
        placeholder="Descripción"
        multiline
        value={descripcion}
        onChangeText={setDescripcion}
      />

      <TextInput
        style={styles.input}
        placeholder="Categoría"
        value={categoria}
        onChangeText={setCategoria}
      />

      <View style={styles.fila}>
        <TouchableOpacity
          style={[
            styles.botonTipo,
            tipo === 'prestamo' && styles.activo,
          ]}
          onPress={() => setTipo('prestamo')}>
          <Text>Préstamo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.botonTipo,
            tipo === 'trueque' && styles.activo,
          ]}
          onPress={() => setTipo('trueque')}>
          <Text>Trueque</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.boton}
        onPress={manejarPublicacion}
        disabled={cargando}>
        {cargando ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.textoBoton}>
            Publicar
          </Text>
        )}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#F0FDFA',
    flexGrow: 1,
  },

  titulo: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#0F766E',
  },

  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CCCCCC',
    borderRadius: 10,
    marginBottom: 15,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },

  descripcion: {
    height: 100,
    textAlignVertical: 'top',
  },

  fila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },

  botonTipo: {
    width: '48%',
    backgroundColor: '#E5E7EB',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },

  activo: {
    backgroundColor: '#99F6E4',
  },

  boton: {
    backgroundColor: '#0F766E',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },

  textoBoton: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
});