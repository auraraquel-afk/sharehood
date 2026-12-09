import {useState} from 'react';
import {
  ActivityIndicator,
  Dimensions,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import type {Objeto} from '../services/objetos';

const ANCHO_FOTO = Dimensions.get('window').width - 44;

function estrellas(promedio: number) {
  const llenas = Math.max(0, Math.min(5, Math.round(promedio)));
  return '★'.repeat(llenas) + '☆'.repeat(5 - llenas);
}

type Props = {
  objeto: Objeto;
  onVolver: () => void;
  onSolicitar: () => void;
  enviando: boolean;
};

// HU09 - Detalle de un objeto de otro vecino
export default function DetalleObjetoScreen({
  objeto,
  onVolver,
  onSolicitar,
  enviando,
}: Props) {
  const [indice, setIndice] = useState(0);
  const disponible = objeto.estado === 'Disponible';
  const etiquetaBoton =
    objeto.tipo === 'Préstamo' ? 'Solicitar préstamo' : 'Proponer trueque';

  return (
    <View style={styles.pantalla}>
      <View style={styles.cabecera}>
        <Pressable
          onPress={onVolver}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Volver al catálogo">
          <Text style={styles.atras}>‹ Atrás</Text>
        </Pressable>

        <Text style={styles.cabeceraTitulo}>Detalle del objeto</Text>
      </View>

      <ScrollView contentContainerStyle={styles.contenido}>
        <ScrollView
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={evento =>
            setIndice(
              Math.round(evento.nativeEvent.contentOffset.x / ANCHO_FOTO),
            )
          }>
          {objeto.fotos.map((foto, posicion) => (
            <Image
              key={foto}
              source={{uri: foto}}
              style={styles.foto}
              accessibilityLabel={`Foto ${posicion + 1} de ${objeto.fotos.length}`}
            />
          ))}
        </ScrollView>

        {objeto.fotos.length > 1 ? (
          <Text style={styles.contador}>
            {indice + 1} de {objeto.fotos.length}
          </Text>
        ) : null}

        <Text style={styles.nombre}>{objeto.nombre}</Text>
        <Text style={styles.barrio}>{objeto.barrio}</Text>

        <View style={styles.tarjetaDueno}>
          {objeto.dueno.foto ? (
            <Image source={{uri: objeto.dueno.foto}} style={styles.avatar} />
          ) : (
            <View style={styles.avatarVacio}>
              <Text style={styles.avatarTexto}>
                {objeto.dueno.nombre.charAt(0).toUpperCase()}
              </Text>
            </View>
          )}

          <View style={styles.infoDueno}>
            <Text style={styles.duenoNombre}>{objeto.dueno.nombre}</Text>
            <Text style={styles.estrellas}>
              {estrellas(objeto.dueno.promedioCalificacion || 0)}
            </Text>
            <Text style={styles.calificacion}>
              {objeto.dueno.promedioCalificacion
                ? `${objeto.dueno.promedioCalificacion.toFixed(1)} de 5${objeto.dueno.totalCalificaciones ? ` · ${objeto.dueno.totalCalificaciones} ${objeto.dueno.totalCalificaciones === 1 ? 'calificación' : 'calificaciones'}` : ''}`
                : 'Sin calificaciones todavía'}
            </Text>
          </View>
        </View>

        <View style={styles.filaChips}>
          <Text
            style={[
              styles.etiqueta,
              objeto.tipo === 'Préstamo' ? styles.prestamo : styles.trueque,
            ]}>
            {objeto.tipo}
          </Text>
          <Text style={[styles.etiqueta, styles.categoria]}>
            {objeto.categoria}
          </Text>
          <Text style={[styles.etiqueta, styles.estado]}>{objeto.estado}</Text>
        </View>

        <Text style={styles.seccion}>Descripción</Text>
        <Text style={styles.descripcion}>
          {objeto.descripcion || 'El dueño no agregó una descripción.'}
        </Text>

        <Pressable
          onPress={onSolicitar}
          disabled={!disponible || enviando}
          accessibilityRole="button"
          style={({pressed}) => [
            styles.boton,
            (!disponible || enviando) && styles.botonInactivo,
            pressed && styles.botonPresionado,
          ]}>
          {enviando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.textoBoton}>
              {disponible ? etiquetaBoton : `No disponible (${objeto.estado})`}
            </Text>
          )}
        </Pressable>

        {!disponible ? (
          <Text style={styles.nota}>
            Este objeto está {objeto.estado.toLowerCase()}; podrás solicitarlo
            cuando vuelva a estar disponible.
          </Text>
        ) : null}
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
    width: ANCHO_FOTO,
    height: 240,
    borderRadius: 14,
    backgroundColor: '#DCEFEC',
    marginTop: 6,
  },
  contador: {
    alignSelf: 'center',
    fontSize: 12,
    color: '#5B7A76',
    marginTop: 6,
  },
  nombre: {
    fontSize: 21,
    fontWeight: '700',
    color: '#134E4A',
    marginTop: 12,
  },
  barrio: {
    fontSize: 13,
    color: '#5B7A76',
    marginTop: 2,
  },
  tarjetaDueno: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DCEFEC',
    padding: 10,
    marginTop: 14,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#CCFBF1',
  },
  avatarVacio: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: '#0F776F',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarTexto: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '700',
  },
  infoDueno: {
    marginLeft: 10,
  },
  duenoNombre: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#134E4A',
  },
  estrellas: {
    fontSize: 13,
    color: '#F59E0B',
    marginTop: 2,
    letterSpacing: 1,
  },
  calificacion: {
    fontSize: 11.5,
    color: '#5B7A76',
    marginTop: 1,
  },
  filaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 14,
  },
  etiqueta: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 10,
    marginRight: 6,
    overflow: 'hidden',
  },
  prestamo: {
    backgroundColor: '#CCFBF1',
    color: '#0F766E',
  },
  trueque: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
  },
  categoria: {
    backgroundColor: '#F1F5F9',
    color: '#334155',
  },
  estado: {
    backgroundColor: '#DCFCE7',
    color: '#166534',
  },
  seccion: {
    fontSize: 13,
    fontWeight: '700',
    color: '#244A46',
    marginTop: 18,
    marginBottom: 4,
  },
  descripcion: {
    fontSize: 14.5,
    color: '#183B37',
    lineHeight: 21,
  },
  boton: {
    height: 50,
    borderRadius: 11,
    backgroundColor: '#0F776F',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 22,
  },
  botonInactivo: {
    backgroundColor: '#9DBBB7',
  },
  botonPresionado: {
    opacity: 0.85,
  },
  textoBoton: {
    color: '#FFFFFF',
    fontSize: 15.5,
    fontWeight: '700',
  },
  nota: {
    fontSize: 12,
    color: '#5B7A76',
    textAlign: 'center',
    marginTop: 8,
  },
});

