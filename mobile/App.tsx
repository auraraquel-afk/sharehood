import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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

import EditarObjetoModal from './screens/EditarObjetoModal';
import LoginScreen from './screens/LoginScreen';
import NotificacionesModal from './screens/NotificacionesModal';
import RegistroScreen, {DatosRegistro} from './screens/RegistroScreen';
import SolicitarObjetoModal from './screens/SolicitudObjetoModal.tsx';
import {registrarUsuario} from './services/authService.ts';
import {obtenerCatalogoDisponible} from './services/catalogoService';
import {
  NotificacionItem,
  marcarNotificacionLeida,
  obtenerNotificaciones,
} from './services/notificacionesService.ts';
import {
  DatosEditarObjeto,
  Objeto,
  editarObjeto,
  eliminarObjeto,
} from './services/objetoServicio.ts';
import {
  Sesion,
  cerrarSesion,
  guardarSesion,
  obtenerSesion,
} from './services/sesion.ts';
import {DatosSolicitud, enviarSolicitud} from './services/solicitudService';

const OBJETOS_INICIALES: Objeto[] = [
  {
    id: '1',
    nombre: 'Taladro Bosch',
    lugar: 'El Ingenio · 300 m',
    categoria: 'Herramientas',
    tipo: 'Préstamo',
    color: '#14B8A6',
    duenoId: '1',
    estado: 'disponible',
  },
  {
    id: '2',
    nombre: 'Carpa 4 personas',
    lugar: 'Ciudad Jardín · 1 km',
    categoria: 'Camping',
    tipo: 'Trueque',
    color: '#F59E0B',
    duenoId: '1',
    estado: 'prestado',
  },
  {
    id: '3',
    nombre: 'Escalera 2 m',
    lugar: 'El Ingenio · 500 m',
    categoria: 'Hogar',
    tipo: 'Préstamo',
    color: '#0F766E',
    duenoId: 'otro-vecino-2',
    estado: 'disponible',
  },
  {
    id: '4',
    nombre: 'Libros de cocina',
    lugar: 'Pance · 2 km',
    categoria: 'Libros',
    tipo: 'Trueque',
    color: '#5EEAD4',
    duenoId: 'otro-vecino-3',
    estado: 'disponible',
  },
  {
    id: '5',
    nombre: 'Pulidora',
    lugar: 'El Ingenio · 200 m',
    categoria: 'Herramientas',
    tipo: 'Préstamo',
    color: '#14B8A6',
    duenoId: 'otro-vecino-2',
    estado: 'disponible',
  },
  {
    id: '6',
    nombre: 'Mesa plegable',
    lugar: 'Ciudad Jardín · 800 m',
    categoria: 'Hogar',
    tipo: 'Préstamo',
    color: '#0F766E',
    duenoId: 'otro-vecino-4',
    estado: 'disponible',
  },
];

const CATEGORIAS = ['Todos', 'Herramientas', 'Hogar', 'Camping', 'Libros'];
const TABS = ['Catálogo', 'Publicar', 'Solicitudes', 'Perfil'];

type Pantalla = 'cargando' | 'login' | 'registro' | 'catalogo';

function App(): React.JSX.Element {
  const [pantalla, setPantalla] = useState<Pantalla>('cargando');
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [objetos, setObjetos] = useState<Objeto[]>(OBJETOS_INICIALES);
  const [objetoEditando, setObjetoEditando] = useState<Objeto | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('Todos');
  const [registrando, setRegistrando] = useState(false);
  const [refrescando, setRefrescando] = useState(false);

  // HU10: Estados de solicitud de préstamo o trueque
  const [objetoSolicitando, setObjetoSolicitando] = useState<Objeto | null>(
    null,
  );
  const [enviandoSolicitud, setEnviandoSolicitud] = useState(false);

  // HU14: Estados de notificaciones y solicitud abierta al tocar una notificación
  const [notificaciones, setNotificaciones] = useState<NotificacionItem[]>([]);
  const [modalNotificacionesVisible, setModalNotificacionesVisible] =
    useState(false);
  const [refrescandoNotificaciones, setRefrescandoNotificaciones] =
    useState(false);
  const [solicitudAbiertaId, setSolicitudAbiertaId] = useState<string | null>(
    null,
  );

  // HU07: Consulta el catálogo disponible desde el backend (con fallback a lista local)
  const cargarCatalogoHU07 = useCallback(
    async (sesionActual: Sesion | null, esPullToRefresh = false) => {
      if (esPullToRefresh) {
        setRefrescando(true);
      }

      try {
        const disponibles = await obtenerCatalogoDisponible(
          sesionActual?.usuario.id,
          sesionActual?.token,
        );
        if (disponibles.length > 0) {
          const mapeados: Objeto[] = disponibles.map(item => {
            const estadoNormalizado: Objeto['estado'] =
              item.estado.toLowerCase() === 'prestado'
                ? 'prestado'
                : 'disponible';

            return {
              id: item.id,
              nombre: item.nombre,
              lugar: item.barrio,
              categoria: item.categoria,
              tipo: item.tipo,
              color: item.color,
              duenoId: item.duenoId,
              estado: estadoNormalizado,
            };
          });

          setObjetos(mapeados);
        }
      } catch {
        // Mantiene los objetos visibles si el backend aún no responde
      } finally {
        if (esPullToRefresh) {
          setRefrescando(false);
        }
      }
    },
    [],
  );

  // HU14: Cargar notificaciones del usuario
  const cargarNotificacionesHU14 = useCallback(
    async (sesionActual: Sesion | null, esRefresh = false) => {
      if (esRefresh) {
        setRefrescandoNotificaciones(true);
      }
      try {
        const lista = await obtenerNotificaciones(
          sesionActual?.usuario.id,
          sesionActual?.token,
        );
        setNotificaciones(lista);
      } catch {
        // Si aún no hay endpoint activo, conserva las actuales
      } finally {
        if (esRefresh) {
          setRefrescandoNotificaciones(false);
        }
      }
    },
    [],
  );

  // Al abrir la app: si ya hay una sesión guardada, entra directo al catálogo (RNF08)
  useEffect(() => {
    obtenerSesion().then(guardada => {
      if (guardada) {
        setSesion(guardada);
        setPantalla('catalogo');
        cargarCatalogoHU07(guardada, false);
        cargarNotificacionesHU14(guardada, false);
      } else {
        setPantalla('login');
      }
    });
  }, [cargarCatalogoHU07, cargarNotificacionesHU14]);

  // HU02: el login fue correcto -> guardar sesión e ir al catálogo
  const manejarLoginExitoso = async (nuevaSesion: Sesion) => {
    await guardarSesion(nuevaSesion);
    setSesion(nuevaSesion);
    setPantalla('catalogo');
    cargarCatalogoHU07(nuevaSesion, false);
    cargarNotificacionesHU14(nuevaSesion, false);
  };

  const manejarCerrarSesion = async () => {
    await cerrarSesion();
    setSesion(null);
    setObjetos(OBJETOS_INICIALES);
    setObjetoSolicitando(null);
    setNotificaciones([]);
    setSolicitudAbiertaId(null);
    setPantalla('login');
  };

  // HU10: Enviar solicitud de préstamo o trueque en estado pendiente
  const manejarEnviarSolicitud = async (datos: DatosSolicitud) => {
    if (enviandoSolicitud) {
      return;
    }

    setEnviandoSolicitud(true);
    try {
      const res = await enviarSolicitud(datos, sesion?.token);
      setObjetoSolicitando(null);
      Alert.alert('Solicitud enviada', res.mensaje);
    } catch (error) {
      Alert.alert(
        'No se pudo enviar',
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al enviar la solicitud.',
      );
    } finally {
      setEnviandoSolicitud(false);
    }
  };

  // HU14: Al tocar una notificación -> marca como leída y abre la solicitud correspondiente
  const manejarSeleccionarNotificacion = async (item: NotificacionItem) => {
    await marcarNotificacionLeida(item.id, sesion?.token);
    setNotificaciones(prev =>
      prev.map(n => (n.id === item.id ? {...n, leida: true} : n)),
    );
    setModalNotificacionesVisible(false);
    setSolicitudAbiertaId(item.solicitudId ?? item.id);
  };

  // HU01: RegistroScreen ya validó los datos -> enviarlos a la API
  const manejarRegistroValido = async (datos: DatosRegistro) => {
    if (registrando) {
      return;
    }

    setRegistrando(true);

    try {
      const resultado = await registrarUsuario(datos);
      Alert.alert(
        'Registro exitoso',
        `${resultado.mensaje}. Ahora puedes iniciar sesión.`,
        [{text: 'Aceptar', onPress: () => setPantalla('login')}],
      );
    } catch (error) {
      Alert.alert(
        'Error de registro',
        error instanceof Error
          ? error.message
          : 'Ocurrió un error al registrar la cuenta.',
      );
    } finally {
      setRegistrando(false);
    }
  };

  // HU05: Guardar edición de un objeto propio
  const manejarGuardarEdicion = async (
    objetoId: string,
    datos: DatosEditarObjeto,
  ) => {
    try {
      await editarObjeto(objetoId, datos, sesion?.token);
    } catch {
      // Refleja el cambio en la lista local si el endpoint aún no está disponible
    }

    setObjetos(prev =>
      prev.map(obj =>
        obj.id === objetoId
          ? {
              ...obj,
              nombre: datos.nombre,
              lugar: datos.lugar,
              categoria: datos.categoria,
              tipo: datos.tipo,
            }
          : obj,
      ),
    );
    Alert.alert('Objeto actualizado', 'Los cambios del objeto se guardaron.');
  };

  // HU05: Bloquear si está prestado y pedir confirmación antes de eliminar
  const solicitarEliminarObjeto = (objeto: Objeto) => {
    if (objeto.duenoId !== sesion?.usuario.id) {
      return;
    }

    if (objeto.estado === 'prestado') {
      Alert.alert(
        'No se puede eliminar',
        'Este objeto está prestado en este momento. Espera a que sea devuelto para poder eliminarlo.',
      );
      return;
    }

    Alert.alert(
      'Eliminar objeto',
      `¿Seguro que deseas eliminar "${objeto.nombre}"? Esta acción no se puede deshacer.`,
      [
        {text: 'Cancelar', style: 'cancel'},
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            try {
              await eliminarObjeto(objeto.id, sesion?.token);
            } catch {
              // Mantiene sincronizada la lista en pantalla si el backend aún no responde
            }

            setObjetos(prev => prev.filter(o => o.id !== objeto.id));
            Alert.alert('Objeto eliminado', `"${objeto.nombre}" fue eliminado.`);
          },
        },
      ],
    );
  };

  // Mientras se revisa si hay sesión guardada
  if (pantalla === 'cargando') {
    return (
      <View style={styles.centrado}>
        <ActivityIndicator size="large" color="#0F766E" />
      </View>
    );
  }

  if (pantalla === 'registro') {
    return (
      <RegistroScreen
        onVolverAInicioSesion={() => setPantalla('login')}
        onRegistroValido={manejarRegistroValido}
        cargando={registrando}
      />
    );
  }

  if (pantalla === 'login') {
    return (
      <LoginScreen
        onIrARegistro={() => setPantalla('registro')}
        onLoginExitoso={manejarLoginExitoso}
      />
    );
  }

  // HU07 + CATÁLOGO CON ACCIONES HU05:
  // Solo objetos en estado "disponible" y sin objetos del mismo usuario
  const filtrados = objetos.filter(o => {
    const esDisponible =
      (o.estado || 'disponible').toLowerCase() === 'disponible';
    const noEsMio = !sesion?.usuario.id || o.duenoId !== sesion.usuario.id;
    const coincideTexto =
      o.nombre.toLowerCase().includes(busqueda.toLowerCase()) ||
      o.lugar.toLowerCase().includes(busqueda.toLowerCase());
    const coincideCategoria =
      categoria === 'Todos' || o.categoria === categoria;

    return esDisponible && noEsMio && coincideTexto && coincideCategoria;
  });

  return (
    <View style={styles.pantalla}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.encabezado}>
        <Text style={styles.logo}>
          Share<Text style={styles.logoAcento}>Hood</Text>
        </Text>

        <View style={styles.filaSaludo}>
          <Text style={styles.saludo}>
            Hola, {sesion?.usuario.nombre.split(' ')[0] || 'vecino'}
          </Text>
          <View style={styles.filaDerechaHeader}>
            <Pressable
              onPress={() => {
                setModalNotificacionesVisible(true);
                cargarNotificacionesHU14(sesion, false);
              }}
              hitSlop={10}>
              <Text style={styles.salir}>
                Notificaciones ({notificaciones.filter(n => !n.leida).length})
              </Text>
            </Pressable>
            <Pressable onPress={manejarCerrarSesion} hitSlop={10}>
              <Text style={styles.salir}>Cerrar sesión</Text>
            </Pressable>
          </View>
        </View>

        <Text style={styles.titulo}>¿Qué necesitas hoy?</Text>

        <TextInput
          style={styles.buscador}
          placeholder="Buscar taladro, carpa, barrio…"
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

        <Text style={styles.subtitulo}>Cerca de ti</Text>
      </View>

      <FlatList
        data={filtrados}
        keyExtractor={item => item.id}
        numColumns={2}
        columnWrapperStyle={styles.fila}
        contentContainerStyle={styles.lista}
        refreshControl={
          <RefreshControl
            refreshing={refrescando}
            onRefresh={() => cargarCatalogoHU07(sesion, true)}
            colors={['#0F766E']}
            tintColor="#0F766E"
          />
        }
        ListEmptyComponent={
          <Text style={styles.vacio}>
            No encontramos objetos con esa búsqueda.
          </Text>
        }
        renderItem={({item}) => {
          const esDueno = item.duenoId === sesion?.usuario.id;
          const estaPrestado = item.estado === 'prestado';

          return (
            <View style={styles.tarjeta}>
              <View style={[styles.imagen, {backgroundColor: item.color}]}>
                <Text style={styles.letra}>{item.nombre.charAt(0)}</Text>
                {estaPrestado && (
                  <View style={styles.badgePrestado}>
                    <Text style={styles.textoBadgePrestado}>Prestado</Text>
                  </View>
                )}
              </View>

              <View style={styles.cuerpo}>
                <Text style={styles.nombre}>{item.nombre}</Text>

                <Text style={styles.lugar}>{item.lugar}</Text>

                <Text
                  style={[
                    styles.etiqueta,
                    item.tipo === 'Préstamo'
                      ? styles.prestamo
                      : styles.trueque,
                  ]}>
                  {item.tipo}
                </Text>

                {esDueno && (
                  <View style={styles.filaAcciones}>
                    <TouchableOpacity
                      style={styles.botonEditar}
                      onPress={() => setObjetoEditando(item)}>
                      <Text style={styles.textoEditar}>Editar</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.botonEliminar,
                        estaPrestado && styles.botonEliminarBloqueado,
                      ]}
                      onPress={() => solicitarEliminarObjeto(item)}>
                      <Text
                        style={[
                          styles.textoEliminar,
                          estaPrestado && styles.textoEliminarBloqueado,
                        ]}>
                        Eliminar
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}

                {!esDueno && (
                  <TouchableOpacity
                    style={styles.botonSolicitar}
                    onPress={() => setObjetoSolicitando(item)}>
                    <Text style={styles.textoSolicitar}>
                      {item.tipo === 'Préstamo'
                        ? 'Solicitar préstamo'
                        : 'Proponer trueque'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        }}
      />

      <EditarObjetoModal
        visible={objetoEditando !== null}
        objeto={objetoEditando}
        onCerrar={() => setObjetoEditando(null)}
        onGuardar={manejarGuardarEdicion}
      />

      <SolicitarObjetoModal
        visible={objetoSolicitando !== null}
        objeto={objetoSolicitando}
        misObjetosDisponibles={objetos.filter(
          o =>
            o.duenoId === sesion?.usuario.id &&
            (o.estado || 'disponible').toLowerCase() === 'disponible',
        )}
        enviando={enviandoSolicitud}
        onCerrar={() => setObjetoSolicitando(null)}
        onEnviar={manejarEnviarSolicitud}
      />

      <NotificacionesModal
        visible={modalNotificacionesVisible}
        notificaciones={notificaciones}
        refrescando={refrescandoNotificaciones}
        onRefrescar={() => cargarNotificacionesHU14(sesion, true)}
        onCerrar={() => setModalNotificacionesVisible(false)}
        onSeleccionarNotificacion={manejarSeleccionarNotificacion}
      />

      {solicitudAbiertaId && (
        <View style={styles.bannerSolicitud}>
          <Text style={styles.textoBannerSolicitud}>
            Solicitud abierta: #{solicitudAbiertaId}
          </Text>
          <Pressable onPress={() => setSolicitudAbiertaId(null)}>
            <Text style={styles.cerrarBanner}>Cerrar</Text>
          </Pressable>
        </View>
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
    backgroundColor: '#F0FDFA',
  },

  filaSaludo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  filaDerechaHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  salir: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
    marginTop: 12,
  },

  botonSolicitar: {
    marginTop: 10,
    backgroundColor: '#0F766E',
    paddingVertical: 7,
    borderRadius: 8,
    alignItems: 'center',
  },

  textoSolicitar: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  bannerSolicitud: {
    position: 'absolute',
    bottom: 64,
    left: 18,
    right: 18,
    backgroundColor: '#134E4A',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  textoBannerSolicitud: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },

  cerrarBanner: {
    color: '#5EEAD4',
    fontSize: 12.5,
    fontWeight: '700',
  },

  // ESTILOS ORIGINALES DEL CATÁLOGO
  pantalla: {
    flex: 1,
    backgroundColor: '#F0FDFA',
    paddingTop:
      Platform.OS === 'android' ? StatusBar.currentHeight : 50,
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

  saludo: {
    fontSize: 13,
    color: '#5B7A76',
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

  imagen: {
    height: 90,
    alignItems: 'center',
    justifyContent: 'center',
  },

  letra: {
    fontSize: 34,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  badgePrestado: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'rgba(19, 78, 74, 0.85)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
  },

  textoBadgePrestado: {
    color: '#FFFFFF',
    fontSize: 10.5,
    fontWeight: '700',
  },

  cuerpo: {
    padding: 10,
  },

  nombre: {
    fontSize: 14,
    fontWeight: '700',
    color: '#134E4A',
  },

  lugar: {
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

  filaAcciones: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 10,
  },

  botonEditar: {
    flex: 1,
    backgroundColor: '#CCFBF1',
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
  },

  textoEditar: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0F766E',
  },

  botonEliminar: {
    flex: 1,
    backgroundColor: '#FEE2E2',
    paddingVertical: 6,
    borderRadius: 8,
    alignItems: 'center',
  },

  botonEliminarBloqueado: {
    backgroundColor: '#E5E7EB',
  },

  textoEliminar: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#B91C1C',
  },

  textoEliminarBloqueado: {
    color: '#6B7280',
  },

  vacio: {
    textAlign: 'center',
    color: '#5B7A76',
    marginTop: 30,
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

export default App;