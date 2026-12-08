import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';

import {
  ObjetoCatalogo,
  obtenerCatalogoDisponible,
} from '../services/catalogoService';

const CATEGORIAS = ['Todos', 'Herramientas', 'Hogar', 'Camping', 'Libros'];
const TABS = ['Catálogo', 'Publicar', 'Solicitudes', 'Perfil'];

type CatalogoScreenProps = {
  nombreUsuario: string;
  usuarioId?: string;
  token?: string;
  onCerrarSesion: () => void;
};

export default function CatalogoScreen({
  nombreUsuario,
  usuarioId,
  token,
  onCerrarSesion,
}: CatalogoScreenProps) {
  const [objetos, setObjetos] = useState<ObjetoCatalogo[]>([]);
  const [cargandoInicial, setCargandoInicial] = useState(true);
  const [refrescando, setRefrescando] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('Todos');

  const cargarCatalogo = useCallback(
    async (esPullToRefresh = false) => {
      if (esPullToRefresh) {
        setRefrescando(true);
      } else {
        setCargandoInicial(true);
      }
      setErrorMsg(null);

      try {
        const lista = await obtenerCatalogoDisponible(usuarioId, token);
        setObjetos(lista);
      } catch (error) {
        setErrorMsg(
          error instanceof Error
            ? error.message
            : 'Ocurrió un error al cargar el catálogo.',
        );
      } finally {
        setCargandoInicial(false);
        setRefrescando(false);
      }
    },
    [usuarioId, token],
  );

  useEffect(() => {
    cargarCatalogo(false);
  }, [cargarCatalogo]);

  const filtrados = objetos.filter(item => {
    const coincideTexto =
      item.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      item.barrio.toLowerCase().includes(busqueda.toLowerCase());
    const coincideCategoria =
      categoria === 'Todos' ||
      item.categoria.toLowerCase() === categoria.toLowerCase();
    return coincideTexto && coincideCategoria;
  });

  return (
    <View style={styles.pantalla}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.encabezado}>
        <Text style={styles.logo}>
          Share<Text style={styles.logoAcento}>Hood</Text>
        </Text>

        <View style={styles.filaSaludo}>
          <Text style={styles.saludo}>Hola, {nombreUsuario || 'vecino'}</Text>
          <Pressable onPress={onCerrarSesion} hitSlop={10}>
            <Text style={styles.salir}>Cerrar sesión</Text>
          </Pressable>
        </View>

        <Text style={styles.titulo}>¿Qué necesitas hoy?</Text>

        <TextInput
          style={styles.buscador}
          placeholder="Buscar objeto o barrio…"
          placeholderTextColor="#7A9B97"
          value={busqueda}
          onChangeText={setBusqueda}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {CATEGORIAS.map(c => (
            <TouchableOpacity
              key={c}
              onPress={() => setCategoria(c)}
              style={[styles.chip, categoria === c && styles.chipActivo]}>
              <Text
                style={[
                  styles.chipTexto,
                  categoria === c && styles.chipTextoActivo,
                ]}>
                {c}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.subtitulo}>Disponibles cerca de ti</Text>
      </View>

      {cargandoInicial && !refrescando ? (
        <View style={styles.centrado}>
          <ActivityIndicator size="large" color="#0F766E" />
        </View>
      ) : (
        <FlatList
          data={filtrados}
          keyExtractor={item => item.id}
          numColumns={2}
          columnWrapperStyle={styles.fila}
          contentContainerStyle={styles.lista}
          refreshControl={
            <RefreshControl
              refreshing={refrescando}
              onRefresh={() => cargarCatalogo(true)}
              colors={['#0F766E']}
              tintColor="#0F766E"
            />
          }
          ListEmptyComponent={
            <View style={styles.cajaVacio}>
              <Text style={styles.vacio}>
                {errorMsg || 'No hay objetos disponibles con ese filtro.'}
              </Text>
              <TouchableOpacity
                style={styles.botonReintentar}
                onPress={() => cargarCatalogo(true)}>
                <Text style={styles.textoReintentar}>Actualizar</Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({item}) => (
            <View style={styles.tarjeta}>
              {item.fotoUrl ? (
                <Image
                  source={{uri: item.fotoUrl}}
                  style={styles.foto}
                  resizeMode="cover"
                />
              ) : (
                <View style={[styles.foto, {backgroundColor: item.color}]}>
                  <Text style={styles.letra}>{item.nombre.charAt(0)}</Text>
                </View>
              )}

              <View style={styles.cuerpo}>
                <Text style={styles.nombre} numberOfLines={1}>
                  {item.nombre}
                </Text>

                <Text style={styles.barrio} numberOfLines={1}>
                  {item.barrio}
                </Text>

                <Text
                  style={[
                    styles.etiqueta,
                    item.tipo === 'Préstamo' ? styles.prestamo : styles.trueque,
                  ]}>
                  {item.tipo}
                </Text>
              </View>
            </View>
          )}
        />
      )}

      <View style={styles.barraTabs}>
        {TABS.map((t, i) => (
          <View key={t} style={styles.tab}>
            <View style={[styles.icono, i === 0 && styles.iconoActivo]} />
            <Text style={[styles.tabTexto, i === 0 && styles.tabTextoActivo]}>
              {t}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  centrado: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pantalla: {
    flex: 1,
    backgroundColor: '#F0FDFA',
    paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 50,
  },
  encabezado: {
    paddingHorizontal: 18,
    paddingTop: 12,
  },
  logo: {
    fontSize: 22,
    fontWeight: '800',
    color: '#134E4A',
  },
  logoAcento: {
    color: '#14B8A6',
  },
  filaSaludo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  saludo: {
    fontSize: 13,
    color: '#5B7A76',
    marginTop: 12,
  },
  salir: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
    marginTop: 12,
  },
  titulo: {
    fontSize: 22,
    fontWeight: '700',
    color: '#134E4A',
    marginBottom: 12,
  },
  buscador: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CCE7E3',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: '#134E4A',
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CCE7E3',
    backgroundColor: '#FFFFFF',
    marginRight: 8,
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
  subtitulo: {
    fontSize: 15,
    fontWeight: '700',
    color: '#134E4A',
    marginTop: 16,
    marginBottom: 10,
  },
  lista: {
    paddingHorizontal: 18,
    paddingBottom: 16,
    flexGrow: 1,
  },
  fila: {
    justifyContent: 'space-between',
  },
  tarjeta: {
    width: '48%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#DCEFEC',
    overflow: 'hidden',
    marginBottom: 12,
  },
  foto: {
    height: 95,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  letra: {
    fontSize: 34,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cuerpo: {
    padding: 10,
  },
  nombre: {
    fontSize: 14,
    fontWeight: '700',
    color: '#134E4A',
  },
  barrio: {
    fontSize: 11.5,
    color: '#5B7A76',
    marginTop: 2,
  },
  etiqueta: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 6,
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
  cajaVacio: {
    alignItems: 'center',
    marginTop: 30,
    paddingHorizontal: 16,
  },
  vacio: {
    textAlign: 'center',
    color: '#5B7A76',
    marginBottom: 12,
  },
  botonReintentar: {
    backgroundColor: '#0F766E',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
  },
  textoReintentar: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  barraTabs: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#CCE7E3',
    paddingVertical: 10,
  },
  tab: {
    alignItems: 'center',
  },
  icono: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: '#9DBBB7',
    marginBottom: 3,
  },
  iconoActivo: {
    borderColor: '#0F766E',
    backgroundColor: '#CCFBF1',
  },
  tabTexto: {
    fontSize: 11,
    color: '#7A9B97',
  },
  tabTextoActivo: {
    color: '#0F766E',
    fontWeight: '700',
  },
});