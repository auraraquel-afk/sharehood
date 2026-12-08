import React, {useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import type {DatosEditarObjeto, Objeto} from '../services/objetoServicio';

const CATEGORIAS_EDITAR = ['Herramientas', 'Hogar', 'Camping', 'Libros'];
const TIPOS_EDITAR: Array<'Préstamo' | 'Trueque'> = ['Préstamo', 'Trueque'];

type EditarObjetoModalProps = {
  visible: boolean;
  objeto: Objeto | null;
  onCerrar: () => void;
  onGuardar: (objetoId: string, datos: DatosEditarObjeto) => Promise<void>;
};

export default function EditarObjetoModal({
  visible,
  objeto,
  onCerrar,
  onGuardar,
}: EditarObjetoModalProps) {
  const [nombre, setNombre] = useState('');
  const [lugar, setLugar] = useState('');
  const [categoria, setCategoria] = useState('Herramientas');
  const [tipo, setTipo] = useState<'Préstamo' | 'Trueque'>('Préstamo');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (objeto) {
      setNombre(objeto.nombre);
      setLugar(objeto.lugar);
      setCategoria(objeto.categoria);
      setTipo(objeto.tipo);
    }
  }, [objeto]);

  const manejarGuardar = async () => {
    if (!objeto || guardando) {
      return;
    }

    const nombreLimpio = nombre.trim();
    const lugarLimpio = lugar.trim();

    if (!nombreLimpio || !lugarLimpio) {
      Alert.alert('Campos obligatorios', 'Ingresa el nombre y la ubicación del objeto.');
      return;
    }

    setGuardando(true);
    try {
      await onGuardar(objeto.id, {
        nombre: nombreLimpio,
        lugar: lugarLimpio,
        categoria,
        tipo,
      });
      onCerrar();
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onCerrar}>
      <View style={styles.fondo}>
        <View style={styles.tarjeta}>
          <View style={styles.encabezado}>
            <Text style={styles.titulo}>Editar objeto</Text>
            <Pressable onPress={onCerrar} hitSlop={10} disabled={guardando}>
              <Text style={styles.cerrar}>Cerrar</Text>
            </Pressable>
          </View>

          <ScrollView keyboardShouldPersistTaps="handled">
            <Text style={styles.etiqueta}>Nombre del objeto</Text>
            <TextInput
              style={styles.campo}
              value={nombre}
              onChangeText={setNombre}
              placeholder="Ej. Taladro Bosch"
              placeholderTextColor="#8A9A97"
            />

            <Text style={styles.etiqueta}>Ubicación / referencia</Text>
            <TextInput
              style={styles.campo}
              value={lugar}
              onChangeText={setLugar}
              placeholder="Ej. El Ingenio · 300 m"
              placeholderTextColor="#8A9A97"
            />

            <Text style={styles.etiqueta}>Categoría</Text>
            <View style={styles.filaOpciones}>
              {CATEGORIAS_EDITAR.map(cat => (
                <TouchableOpacity
                  key={cat}
                  onPress={() => setCategoria(cat)}
                  style={[
                    styles.chip,
                    categoria === cat && styles.chipActivo,
                  ]}>
                  <Text
                    style={[
                      styles.chipTexto,
                      categoria === cat && styles.chipTextoActivo,
                    ]}>
                    {cat}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.etiqueta}>Modalidad</Text>
            <View style={styles.filaOpciones}>
              {TIPOS_EDITAR.map(t => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setTipo(t)}
                  style={[
                    styles.chip,
                    tipo === t && styles.chipActivo,
                  ]}>
                  <Text
                    style={[
                      styles.chipTexto,
                      tipo === t && styles.chipTextoActivo,
                    ]}>
                    {t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            <Pressable
              onPress={manejarGuardar}
              disabled={guardando}
              style={({pressed}) => [
                styles.botonGuardar,
                (pressed || guardando) && styles.botonDeshabilitado,
              ]}>
              {guardando ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.textoGuardar}>Guardar cambios</Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: {
    flex: 1,
    backgroundColor: 'rgba(19, 78, 74, 0.45)',
    justifyContent: 'flex-end',
  },
  tarjeta: {
    backgroundColor: '#F0FDFA',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    maxHeight: '85%',
  },
  encabezado: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  titulo: {
    fontSize: 19,
    fontWeight: '800',
    color: '#134E4A',
  },
  cerrar: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F766E',
  },
  etiqueta: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#134E4A',
    marginTop: 10,
    marginBottom: 6,
  },
  campo: {
    height: 46,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CCE7E3',
    borderRadius: 10,
    paddingHorizontal: 12,
    fontSize: 14.5,
    color: '#134E4A',
  },
  filaOpciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#CCE7E3',
    backgroundColor: '#FFFFFF',
  },
  chipActivo: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  chipTexto: {
    fontSize: 13,
    color: '#134E4A',
  },
  chipTextoActivo: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  botonGuardar: {
    height: 48,
    borderRadius: 11,
    backgroundColor: '#0F766E',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },
  botonDeshabilitado: {
    opacity: 0.75,
  },
  textoGuardar: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
});