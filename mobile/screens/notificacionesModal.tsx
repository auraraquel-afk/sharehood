import React from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import {NotificacionItem} from '../services/notificacionesService.ts';

type NotificacionesModalProps = {
  visible: boolean;
  notificaciones: NotificacionItem[];
  refrescando: boolean;
  onRefrescar: () => void;
  onCerrar: () => void;
  onSeleccionarNotificacion: (item: NotificacionItem) => void;
};

export default function NotificacionesModal({
  visible,
  notificaciones,
  refrescando,
  onRefrescar,
  onCerrar,
  onSeleccionarNotificacion,
}: NotificacionesModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onCerrar}>
      <View style={styles.fondo}>
        <View style={styles.contenedor}>
          <View style={styles.encabezado}>
            <Text style={styles.titulo}>Notificaciones</Text>
            <Pressable onPress={onCerrar} hitSlop={10}>
              <Text style={styles.cerrar}>✕</Text>
            </Pressable>
          </View>

          <Text style={styles.subtitulo}>
            Toca una notificación para abrir la solicitud correspondiente.
          </Text>

          <FlatList
            data={notificaciones}
            keyExtractor={item => item.id}
            refreshControl={
              <RefreshControl
                refreshing={refrescando}
                onRefresh={onRefrescar}
                colors={['#0F766E']}
                tintColor="#0F766E"
              />
            }
            ListEmptyComponent={
              <Text style={styles.vacio}>
                No tienes notificaciones por el momento.
              </Text>
            }
            renderItem={({item}) => (
              <TouchableOpacity
                style={[styles.item, !item.leida && styles.itemNoLeido]}
                onPress={() => onSeleccionarNotificacion(item)}>
                <View style={styles.filaSuperior}>
                  <Text style={styles.itemTitulo} numberOfLines={1}>
                    {item.titulo}
                  </Text>
                  {!item.leida && <View style={styles.puntoNuevo} />}
                </View>

                <Text style={styles.itemMensaje}>{item.mensaje}</Text>

                <Text style={styles.verSolicitud}>
                  {item.solicitudId
                    ? `Abrir solicitud #${item.solicitudId}`
                    : 'Ver detalle de solicitud'}
                </Text>
              </TouchableOpacity>
            )}
          />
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
    maxHeight: '82%',
    minHeight: 280,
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
  subtitulo: {
    fontSize: 12.5,
    color: '#5B7A76',
    marginTop: 4,
    marginBottom: 14,
  },
  item: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DCEFEC',
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
  },
  itemNoLeido: {
    borderColor: '#14B8A6',
    backgroundColor: '#CCFBF1',
  },
  filaSuperior: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTitulo: {
    fontSize: 14,
    fontWeight: '700',
    color: '#134E4A',
    flex: 1,
  },
  puntoNuevo: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: '#0F766E',
    marginLeft: 8,
  },
  itemMensaje: {
    fontSize: 13,
    color: '#134E4A',
    marginTop: 4,
  },
  verSolicitud: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0F766E',
    marginTop: 8,
  },
  vacio: {
    textAlign: 'center',
    color: '#5B7A76',
    marginTop: 32,
  },
});