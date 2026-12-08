import {
  Alert,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type {EstadoObjeto, Objeto} from '../services/objetos';

export const ESTADOS: {id: EstadoObjeto; color: string; fondo: string}[] = [
  {id: 'Disponible', color: '#166534', fondo: '#DCFCE7'},
  {id: 'Prestado', color: '#92400E', fondo: '#FEF3C7'},
  {id: 'Intercambiado', color: '#334155', fondo: '#E2E8F0'},
];

function formatearFecha(iso: string) {
  const fecha = new Date(iso);

  if (Number.isNaN(fecha.getTime())) {
    return '';
  }

  const dia = String(fecha.getDate()).padStart(2, '0');
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');

  return `${dia}/${mes}/${fecha.getFullYear()}`;
}

type Props = {
  publicacion: Objeto;
  onVolver: () => void;
  onCambiarEstado: (estado: EstadoObjeto) => void;
  onEliminar: () => void;
};

// Detalle de una publicación propia (parte de HU05)
export default function DetallePublicacionScreen({
  publicacion,
  onVolver,
  onCambiarEstado,
  onEliminar,
}: Props) {
  const confirmarEliminar = () => {
    Alert.alert(
      'Eliminar publicación',
      `¿Quitar "${publicacion.nombre}" del catálogo?`,
      [
        {text: 'Cancelar', style: 'cancel'},
        {text: 'Eliminar', style: 'destructive', onPress: onEliminar},
      ],
    );
  };

  const estadoActual =
    ESTADOS.find(e => e.id === publicacion.estado) ?? ESTADOS[0];

  return (
    <View style={styles.pantalla}>
      <View style={styles.cabecera}>
        <Pressable
          onPress={onVolver}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Volver a mis publicaciones">
          <Text style={styles.atras}>‹ Atrás</Text>
        </Pressable>

        <Text style={styles.cabeceraTitulo}>Detalle</Text>
      </View>

      <ScrollView contentContainerStyle={styles.contenido}>
        <Image source={{uri: publicacion.fotos[0]}} style={styles.foto} />

        {publicacion.fotos.length > 1 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.filaMiniaturas}>
            {publicacion.fotos.map(foto => (
              <Image key={foto} source={{uri: foto}} style={styles.miniatura} />
            ))}
          </ScrollView>
        ) : null}

        <Text style={styles.nombre}>{publicacion.nombre}</Text>

        <View style={styles.filaMeta}>
          <Text style={styles.meta}>{publicacion.barrio}</Text>
          <Text style={styles.meta}>· {formatearFecha(publicacion.creadoEn)}</Text>
        </View>

        <View style={[styles.chipEstado, {backgroundColor: estadoActual.fondo}]}>
          <Text style={[styles.chipEstadoTexto, {color: estadoActual.color}]}>
            {publicacion.estado}
          </Text>
        </View>

        <Text style={styles.etiqueta}>Tipo y categoría</Text>
        <Text style={styles.valor}>
          {publicacion.tipo} · {publicacion.categoria}
        </Text>

        <Text style={styles.etiqueta}>Descripción</Text>
        <Text style={styles.valor}>
          {publicacion.descripcion || 'Sin descripción.'}
        </Text>

        <Text style={styles.etiqueta}>Cambiar estado</Text>
        <View style={styles.filaEstados}>
          {ESTADOS.map(opcion => {
            const activo = publicacion.estado === opcion.id;

            return (
              <Pressable
                key={opcion.id}
                onPress={() => onCambiarEstado(opcion.id)}
                accessibilityRole="button"
                accessibilityState={{selected: activo}}
                style={[
                  styles.opcionEstado,
                  activo && {backgroundColor: opcion.fondo, borderColor: opcion.color},
                ]}>
                <Text
                  style={[
                    styles.opcionEstadoTexto,
                    activo && {color: opcion.color},
                  ]}>
                  {opcion.id}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={confirmarEliminar}
          style={styles.eliminar}
          accessibilityRole="button">
          <Text style={styles.eliminarTexto}>Eliminar publicación</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: '#F2FBF8',
  },
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingBottom: 6,
    gap: 12,
  },
  atras: {
    color: '#0F776F',
    fontSize: 15,
    fontWeight: '700',
  },
  cabeceraTitulo: {
    color: '#134E4A',
    fontSize: 16,
    fontWeight: '700',
  },
  contenido: {
    paddingHorizontal: 22,
    paddingBottom: 30,
  },
  foto: {
    width: '100%',
    height: 220,
    borderRadius: 14,
    backgroundColor: '#DCEFEC',
    marginTop: 6,
  },
  filaMiniaturas: {
    marginTop: 8,
  },
  miniatura: {
    width: 66,
    height: 66,
    borderRadius: 10,
    marginRight: 8,
    backgroundColor: '#DCEFEC',
  },
  nombre: {
    fontSize: 21,
    fontWeight: '700',
    color: '#134E4A',
    marginTop: 14,
  },
  filaMeta: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  meta: {
    fontSize: 12.5,
    color: '#5B7A76',
    marginTop: 2,
    marginRight: 4,
  },
  chipEstado: {
    alignSelf: 'flex-start',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 3,
    marginTop: 10,
  },
  chipEstadoTexto: {
    fontSize: 12,
    fontWeight: '700',
  },
  etiqueta: {
    fontSize: 13,
    fontWeight: '700',
    color: '#244A46',
    marginTop: 18,
    marginBottom: 4,
  },
  valor: {
    fontSize: 14.5,
    color: '#183B37',
    lineHeight: 20,
  },
  filaEstados: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  opcionEstado: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CCE7E3',
    backgroundColor: '#FFFFFF',
    marginRight: 8,
    marginBottom: 8,
  },
  opcionEstadoTexto: {
    fontSize: 13,
    color: '#134E4A',
  },
  eliminar: {
    marginTop: 22,
    alignItems: 'center',
  },
  eliminarTexto: {
    color: '#B91C1C',
    fontSize: 14,
    fontWeight: '700',
  },
});

