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

import {Objeto} from '../services/objetoServicio';
import {
  DatosSolicitud,
  validarDatosSolicitud,
} from '../services/solicitudService';

type SolicitarObjetoModalProps = {
  visible: boolean;
  objeto: Objeto | null;
  misObjetosDisponibles: Objeto[];
  enviando: boolean;
  onCerrar: () => void;
  onEnviar: (datos: DatosSolicitud) => Promise<void>;
};

export default function SolicitarObjetoModal({
  visible,
  objeto,
  misObjetosDisponibles,
  enviando,
  onCerrar,
  onEnviar,
}: SolicitarObjetoModalProps) {
  const [fechaEntrega, setFechaEntrega] = useState('');
  const [fechaDevolucion, setFechaDevolucion] = useState('');
  const [objetoOfrecidoId, setObjetoOfrecidoId] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    if (visible) {
      const hoy = new Date();
      const manana = new Date(hoy);
      manana.setDate(hoy.getDate() + 1);

      const formato = (d: Date) => d.toISOString().split('T')[0];

      setFechaEntrega(formato(hoy));
      setFechaDevolucion(formato(manana));
      setObjetoOfrecidoId(
        misObjetosDisponibles.length > 0 ? misObjetosDisponibles[0].id : '',
      );
      setMensaje('');
    }
  }, [visible, objeto, misObjetosDisponibles]);

  if (!objeto) {
    return null;
  }

  const esPrestamo = objeto.tipo === 'Préstamo';

  const manejarConfirmar = async () => {
    const datos: DatosSolicitud = {
      objetoId: objeto.id,
      tipo: objeto.tipo,
      ...(esPrestamo
        ? {fechaEntrega, fechaDevolucion}
        : {objetoOfrecidoId}),
      mensaje,
    };

    const error = validarDatosSolicitud(datos);
    if (error) {
      Alert.alert('Revisa los datos', error);
      return;
    }

    await onEnviar(datos);
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onCerrar}>
      <View style={styles.fondo}>
        <View style={styles.contenedor}>
          <View style={styles.encabezado}>
            <Text style={styles.titulo}>
              {esPrestamo ? 'Solicitar préstamo' : 'Proponer trueque'}
            </Text>
            <Pressable onPress={onCerrar} hitSlop={10}>
              <Text style={styles.cerrar}>✕</Text>
            </Pressable>
          </View>

          <Text style={styles.subtituloObjeto}>
            Objeto: <Text style={styles.negrita}>{objeto.nombre}</Text> (
            {objeto.lugar})
          </Text>

          <ScrollView showsVerticalScrollIndicator={false}>
            {esPrestamo ? (
              <>
                <Text style={styles.label}>Fecha de entrega (AAAA-MM-DD)</Text>
                <TextInput
                  style={styles.input}
                  value={fechaEntrega}
                  onChangeText={setFechaEntrega}
                  placeholder="2026-12-10"
                  placeholderTextColor="#7A9B97"
                />

                <Text style={styles.label}>
                  Fecha de devolución (AAAA-MM-DD)
                </Text>
                <TextInput
                  style={styles.input}
                  value={fechaDevolucion}
                  onChangeText={setFechaDevolucion}
                  placeholder="2026-12-12"
                  placeholderTextColor="#7A9B97"
                />
              </>
            ) : (
              <>
                <Text style={styles.label}>
                  Elige uno de tus objetos disponibles para ofrecer:
                </Text>

                {misObjetosDisponibles.length === 0 ? (
                  <View style={styles.alertaVacio}>
                    <Text style={styles.textoAlertaVacio}>
                      No tienes objetos disponibles publicados para ofrecer en
                      trueque.
                    </Text>
                  </View>
                ) : (
                  misObjetosDisponibles.map(miObj => {
                    const seleccionado = objetoOfrecidoId === miObj.id;
                    return (
                      <TouchableOpacity
                        key={miObj.id}
                        style={[
                          styles.opcionObjeto,
                          seleccionado && styles.opcionObjetoActiva,
                        ]}
                        onPress={() => setObjetoOfrecidoId(miObj.id)}>
                        <View
                          style={[
                            styles.radio,
                            seleccionado && styles.radioActivo,
                          ]}
                        />
                        <View style={styles.infoObjeto}>
                          <Text style={styles.nombreOpcion}>
                            {miObj.nombre}
                          </Text>
                          <Text style={styles.detalleOpcion}>
                            {miObj.categoria} · {miObj.lugar}
                          </Text>
                        </View>
                      </TouchableOpacity>
                    );
                  })
                )}
              </>
            )}

            <Text style={styles.label}>Mensaje para el dueño (opcional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              value={mensaje}
              onChangeText={setMensaje}
              placeholder="Hola vecino, me interesa este objeto..."
              placeholderTextColor="#7A9B97"
              multiline
              numberOfLines={3}
            />
          </ScrollView>

          <View style={styles.filaBotones}>
            <TouchableOpacity
              style={styles.botonCancelar}
              onPress={onCerrar}
              disabled={enviando}>
              <Text style={styles.textoCancelar}>Cancelar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.botonEnviar,
                (!esPrestamo && misObjetosDisponibles.length === 0) || enviando
                  ? styles.botonDeshabilitado
                  : null,
              ]}
              onPress={manejarConfirmar}
              disabled={
                enviando || (!esPrestamo && misObjetosDisponibles.length === 0)
              }>
              {enviando ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.textoEnviar}>Enviar solicitud</Text>
              )}
            </TouchableOpacity>
          </View>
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
  contenedor: {
    backgroundColor: '#F0FDFA',
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 20,
    maxHeight: '85%',
  },
  encabezado: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  titulo: {
    fontSize: 19,
    fontWeight: '800',
    color: '#134E4A',
  },
  cerrar: {
    fontSize: 18,
    fontWeight: '700',
    color: '#5B7A76',
  },
  subtituloObjeto: {
    fontSize: 13,
    color: '#5B7A76',
    marginTop: 6,
    marginBottom: 14,
  },
  negrita: {
    fontWeight: '700',
    color: '#134E4A',
  },
  label: {
    fontSize: 13,
    fontWeight: '700',
    color: '#134E4A',
    marginBottom: 6,
    marginTop: 8,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CCE7E3',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#134E4A',
    marginBottom: 8,
  },
  textArea: {
    minHeight: 76,
    textAlignVertical: 'top',
  },
  alertaVacio: {
    backgroundColor: '#FEF3C7',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  textoAlertaVacio: {
    fontSize: 12.5,
    color: '#92400E',
  },
  opcionObjeto: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CCE7E3',
    borderRadius: 12,
    padding: 10,
    marginBottom: 8,
  },
  opcionObjetoActiva: {
    borderColor: '#0F766E',
    backgroundColor: '#CCFBF1',
  },
  radio: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    borderColor: '#7A9B97',
    marginRight: 10,
  },
  radioActivo: {
    borderColor: '#0F766E',
    backgroundColor: '#0F766E',
  },
  infoObjeto: {
    flex: 1,
  },
  nombreOpcion: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#134E4A',
  },
  detalleOpcion: {
    fontSize: 11.5,
    color: '#5B7A76',
  },
  filaBotones: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  botonCancelar: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CCE7E3',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  textoCancelar: {
    fontSize: 14,
    fontWeight: '700',
    color: '#134E4A',
  },
  botonEnviar: {
    flex: 1.4,
    backgroundColor: '#0F766E',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  botonDeshabilitado: {
    opacity: 0.5,
  },
  textoEnviar: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});