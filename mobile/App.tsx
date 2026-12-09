import React, {useCallback, useEffect, useState} from 'react';
import {
  ActivityIndicator,
  Alert,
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

import LoginScreen from './screens/LoginScreen';
import DetalleObjetoScreen from './screens/DetalleObjetoScreen';
import DetallePublicacionScreen from './screens/DetallePublicacionScreen';
import PublicarScreen from './screens/PublicarScreen';
import RegistroScreen, {DatosRegistro} from './screens/RegistroScreen';
import SolicitudesScreen from './screens/SolicitudesScreen';
import {registrarUsuario} from './services/authService.ts';
import {
  DatosObjeto,
  EstadoObjeto,
  Objeto,
  buscarObjetos,
  cambiarEstadoObjeto,
  eliminarObjeto,
  listarMisPublicaciones,
  publicarObjeto,
} from './services/objetos.ts';
import {
  Solicitud,
  enviarSolicitud,
  calificarUsuario,
  listarSolicitudes,
  responderSolicitud,
} from './services/solicitudes.ts';
import {Aviso, listarAvisos} from './services/notificaciones.ts';
import {obtenerResumenCalificaciones} from './services/calificaciones.ts';
import type {ResumenCalificaciones} from './services/calificaciones.ts';
import {
  Sesion,
  cerrarSesion,
  guardarSesion,
  obtenerSesion,
} from './services/sesion.ts';

const CATEGORIAS = ['Todos', 'Herramientas', 'Hogar', 'Camping', 'Libros', 'Otros'];
const TIPOS_FILTRO = ['Todos', 'Préstamo', 'Trueque'] as const;
type TipoFiltro = (typeof TIPOS_FILTRO)[number];

type Tab = 'catalogo' | 'publicar' | 'solicitudes' | 'perfil';

const TABS: {id: Tab; nombre: string}[] = [
  {id: 'catalogo', nombre: 'Catálogo'},
  {id: 'publicar', nombre: 'Publicar'},
  {id: 'solicitudes', nombre: 'Solicitudes'},
  {id: 'perfil', nombre: 'Perfil'},
];

function dibujarEstrellas(promedio: number) {
  const llenas = Math.max(0, Math.min(5, Math.round(promedio)));
  return '★'.repeat(llenas) + '☆'.repeat(5 - llenas);
}

type Pantalla = 'cargando' | 'login' | 'registro' | 'recuperar' | 'catalogo';

function App(): React.JSX.Element {
  const [pantalla, setPantalla] = useState<Pantalla>('cargando');
  const [sesion, setSesion] = useState<Sesion | null>(null);
  const [busqueda, setBusqueda] = useState('');
  const [categoria, setCategoria] = useState('Todos');
    // HU08 - filtros extra y resultados que vienen del backend
  const [tipoFiltro, setTipoFiltro] = useState<TipoFiltro>('Todos');
  const [barrioFiltro, setBarrioFiltro] = useState('');
  const [resultados, setResultados] = useState<Objeto[]>([]);
  const [buscando, setBuscando] = useState(false);
  const [errorBusqueda, setErrorBusqueda] = useState('');
  const [registrando, setRegistrando] = useState(false);
  const [tab, setTab] = useState<Tab>('catalogo');
  const [objetos, setObjetos] = useState<Objeto[]>([]);
  const [solicitudes, setSolicitudes] = useState<Solicitud[]>([]);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [detalle, setDetalle] = useState<Objeto | null>(null);
  const [publicando, setPublicando] = useState(false);
  const [enviandoSolicitud, setEnviandoSolicitud] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [resumenCalificacion, setResumenCalificacion] = useState<ResumenCalificaciones>({
    nombre: '',
    promedioCalificacion: 0,
    totalCalificaciones: 0,
  });

  const token = sesion?.token || '';
  const miId = sesion?.usuario.id;

  const cargarTodo = useCallback(async () => {
    if (!token) {
      return;
    }

    setCargando(true);

    try {
      // allSettled: si una parte falla (ej. solicitudes), lo demás igual carga
      const [rObjetos, rMios, rHistorial, rAvisos] = await Promise.allSettled([
        buscarObjetos(token),
        listarMisPublicaciones(token),
        listarSolicitudes(token),
        listarAvisos(token, miId || ''),
      ]);

      const disponibles = rObjetos.status === 'fulfilled'
        ? rObjetos.value.map(o => ({...o, esMio: false}))
        : [];
      const propios = rMios.status === 'fulfilled' ? rMios.value : [];
      setObjetos([...disponibles, ...propios]);

      if (rObjetos.status === 'rejected') {
        Alert.alert(
          'No se pudo cargar el catálogo',
          rObjetos.reason instanceof Error
            ? rObjetos.reason.message
            : 'Inténtalo de nuevo.',
        );
      }

      if (rMios.status === 'rejected') {
        Alert.alert(
          'No se pudieron cargar tus publicaciones',
          rMios.reason instanceof Error
            ? rMios.reason.message
            : 'Inténtalo de nuevo.',
        );
      }

      if (rHistorial.status === 'fulfilled') {
        const historial = rHistorial.value;
        setSolicitudes([
          ...(historial?.recibidas ?? []),
          ...(historial?.enviadas ?? []),
        ]);
      } else {
        setSolicitudes([]);
        Alert.alert(
          'No se pudieron cargar las solicitudes',
          rHistorial.reason instanceof Error
            ? rHistorial.reason.message
            : 'Inténtalo de nuevo.',
        );
      }

      if (rAvisos.status === 'fulfilled') {
        setAvisos(rAvisos.value ?? []);
      } else {
        setAvisos([]);
      }

    } finally {
      setCargando(false);
    }
  }, [token, miId]);

  // Al abrir la app: si ya hay sesión guardada, entra directo al catálogo (RNF08)
  useEffect(() => {
    obtenerSesion().then(guardada => {
      if (guardada) {
        setSesion(guardada);
        setPantalla('catalogo');
      } else {
        setPantalla('login');
      }
    });
  }, []);

  useEffect(() => {
    if (pantalla === 'catalogo') {
      cargarTodo();
    }
  }, [pantalla, cargarTodo]);

  useEffect(() => {
    if (tab !== 'perfil' || !miId) return;
    let activo = true;
    obtenerResumenCalificaciones(miId)
      .then(resumen => {
        if (activo) setResumenCalificacion(resumen);
      })
      .catch(() => {
        if (activo) {
          setResumenCalificacion({nombre: '', promedioCalificacion: 0, totalCalificaciones: 0});
        }
      });
    return () => {
      activo = false;
    };
  }, [tab, miId]);

    // HU08: busca en el backend cada vez que cambia un filtro.
  // Espera 400 ms después de la última tecla para no llamar a la API en cada letra.
  useEffect(() => {
    if (pantalla !== 'catalogo' || !token) {
      return;
    }

    let cancelado = false;
    const espera = setTimeout(async () => {
      setBuscando(true);
      try {
        const lista = await buscarObjetos(token, {
          nombre: busqueda,
          categoria,
          tipo: tipoFiltro,
          barrio: barrioFiltro,
        });
        if (!cancelado) {
          setResultados(lista.map(o => ({...o, esMio: o.dueno.id === miId})));
          setErrorBusqueda('');
        }
      } catch (error) {
        if (!cancelado) {
          setResultados([]);
          setErrorBusqueda(
            error instanceof Error ? error.message : 'No se pudo buscar.',
          );
        }
      } finally {
        if (!cancelado) {
          setBuscando(false);
        }

      }
    }, 400);

    return () => {
      cancelado = true;
      clearTimeout(espera);
    };
  }, [pantalla, token, miId, busqueda, categoria, tipoFiltro, barrioFiltro, objetos]);

  const hayFiltros =
    busqueda.trim() !== '' ||
    categoria !== 'Todos' ||
    tipoFiltro !== 'Todos' ||
    barrioFiltro.trim() !== '';

  const limpiarFiltros = () => {
    setBusqueda('');
    setCategoria('Todos');
    setTipoFiltro('Todos');
    setBarrioFiltro('');
  };
  
  // HU02: el login fue correcto -> guardar sesión e ir al catálogo
  const manejarLoginExitoso = async (nuevaSesion: Sesion) => {
    await guardarSesion(nuevaSesion);
    setSesion(nuevaSesion);
    setTab('catalogo');
    setPantalla('catalogo');
  };

  const manejarCerrarSesion = async () => {
    await cerrarSesion();
    setSesion(null);
    setObjetos([]);
    setSolicitudes([]);
    setAvisos([]);
    setDetalle(null);
    setTab('catalogo');
    setPantalla('login');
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

  // HU04: PublicarScreen validó los datos -> enviarlos a la API
  const manejarPublicacion = async (datos: DatosObjeto): Promise<boolean> => {
    if (publicando) {
      return false;
    }
    if (!token) {
      Alert.alert('Sesión vencida', 'Inicia sesión de nuevo para publicar.');
      return false;
    }

    setPublicando(true);

    try {
      const creado = await publicarObjeto(token, datos);
      setObjetos(actuales => [{...creado, esMio: true}, ...actuales]);
      setBusqueda('');
      setCategoria('Todos');
      setTab('perfil');
      Alert.alert(
        '¡Objeto publicado!',
        `"${creado.nombre}" está disponible para tus vecinos. Lo encontrarás en Mis publicaciones.`,
      );
      return true;
    } catch (error) {
      Alert.alert(
        'No se pudo publicar',
        error instanceof Error ? error.message : 'Inténtalo de nuevo.',
      );
      return false;
    } finally {
      setPublicando(false);
    }
  };


  // HU05: detalle de una publicación propia
  const abrirDetalle = (objeto: Objeto) => {
    setDetalle(objeto);
  };

  const volverDeDetalle = () => {
    setDetalle(null);
  };

  const manejarCambioEstado = async (estado: EstadoObjeto) => {
    if (!detalle || !token) {
      return;
    }

    try {
      const actualizado = await cambiarEstadoObjeto(token, detalle.id, estado);
      setObjetos(actuales =>
        actuales.map(o =>
          o.id === actualizado.id ? {...o, ...actualizado, esMio: true} : o,
        ),
      );
      setDetalle(prev => (prev ? {...prev, ...actualizado, esMio: true} : prev));
    } catch (error) {
      Alert.alert(
        'No se pudo cambiar el estado',
        error instanceof Error ? error.message : 'Inténtalo de nuevo.',
      );
    }
  };

  const manejarEliminar = async () => {
    if (!detalle || !token) {
      return;
    }

    const id = detalle.id;

    try {
      await eliminarObjeto(token, id);
      setObjetos(actuales => actuales.filter(o => o.id !== id));
      setSolicitudes(actuales => actuales.filter(s => s.objeto.id !== id));
      setDetalle(null);
      Alert.alert(
        'Publicación eliminada',
        'El objeto ya no aparece en el catálogo.',
      );
    } catch (error) {
      Alert.alert(
        'No se pudo eliminar',
        error instanceof Error ? error.message : 'Inténtalo de nuevo.',
      );
    }
  };

  // HU12: enviar una solicitud por un objeto de otro vecino
  const solicitarObjeto = async (objeto: Objeto) => {
    if (!token || enviandoSolicitud) {
      return;
    }

    setEnviandoSolicitud(true);

    try {
      await enviarSolicitud(token, objeto.id, objeto.tipo);
      await cargarTodo();
      setDetalle(null);
      Alert.alert(
        'Solicitud enviada',
        `Le pediste "${objeto.nombre}" a ${objeto.dueno.nombre}.`,
      );
    } catch (error) {
      Alert.alert(
        'No se pudo enviar',
        error instanceof Error ? error.message : 'Inténtalo de nuevo.',
      );
    } finally {
      setEnviandoSolicitud(false);
    }
  };

  const alTocarObjeto = (objeto: Objeto) => {
    setDetalle(objeto);
  };

  const responder = async (
    solicitud: Solicitud,
    estado: 'Aceptada' | 'Rechazada' | 'Devuelto',
    mensaje: string,
    fechaDevolucion?: string,
  ) => {
    if (!token) {
      return;
    }

    try {
      await responderSolicitud(token, solicitud.id, estado, fechaDevolucion);
      await cargarTodo();
      Alert.alert('Solicitud actualizada', mensaje);
    } catch (error) {
      Alert.alert(
        'No se pudo responder',
        error instanceof Error ? error.message : 'Inténtalo de nuevo.',
      );
    }
  };

  const manejarCalificacion = async (
    solicitud: Solicitud,
    estrellas: number,
    comentario: string,
  ) => {
    if (!token || !solicitud.usuarioCalificadoId) {
      Alert.alert('No se pudo calificar', 'No encontramos al dueño de esta publicación.');
      throw new Error('No se encontró al dueño de esta publicación.');
    }
    try {
      await calificarUsuario(token, solicitud.id, solicitud.usuarioCalificadoId, estrellas, comentario);
      await cargarTodo();
      Alert.alert('Calificación enviada', `Gracias por calificar a ${solicitud.vecino}.`);
    } catch (error) {
      Alert.alert(
        'No se pudo calificar',
        error instanceof Error ? error.message : 'Inténtalo de nuevo.',
      );
      throw error;
    }
  };

  const aceptarSolicitud = (solicitud: Solicitud) => {
    if (solicitud.tipo === 'Trueque') {
      responder(solicitud, 'Aceptada', 'Intercambio aceptado.');
      return;
    }

    const DIA = 24 * 60 * 60 * 1000;

    const opcion = (texto: string, fecha: Date) => ({
      text: texto,
      onPress: () =>
        responder(
          solicitud,
          'Aceptada',
          `Devolución acordada para el ${fecha.toLocaleDateString('es-CO')}.`,
          fecha.toISOString(),
        ),
    });

    Alert.alert(
      'Fecha de devolución',
      `¿Cuándo debe devolverse "${solicitud.objeto.nombre}"? Avisaremos un día antes a los dos.`,
      [
        opcion('Hoy (para probar)', new Date()),
        opcion('En 1 día', new Date(Date.now() + DIA)),
        opcion('En 3 días', new Date(Date.now() + 3 * DIA)),
        opcion('En 7 días', new Date(Date.now() + 7 * DIA)),
        {text: 'Cancelar', style: 'cancel'},
      ],
    );
  };

  const rechazarSolicitud = (solicitud: Solicitud) =>
    responder(solicitud, 'Rechazada', 'Rechazaste la solicitud.');

  const marcarDevuelto = (solicitud: Solicitud) =>
    responder(solicitud, 'Devuelto', 'El objeto vuelve a estar Disponible.');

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
  const misObjetos = objetos.filter(o => o.esMio);

    // HU08: el filtrado ahora lo hace el backend (/objetos/busqueda)
  const filtrados = resultados;

  if (detalle) {
    return (
      <View style={styles.pantalla}>
        <StatusBar barStyle="dark-content" />

        {detalle.esMio ? (
          <DetallePublicacionScreen
            publicacion={detalle}
            onVolver={volverDeDetalle}
            onCambiarEstado={manejarCambioEstado}
            onEliminar={manejarEliminar}
          />
        ) : (
          <DetalleObjetoScreen
            objeto={detalle}
            onVolver={volverDeDetalle}
            onSolicitar={() => solicitarObjeto(detalle)}
            enviando={enviandoSolicitud}
          />
        )}
      </View>
    );
  }

  const renderContenido = () => {
    if (tab === 'publicar') {
      return (
        <PublicarScreen
          barrio={sesion?.usuario.barrio || ''}
          onPublicado={manejarPublicacion}
          cargando={publicando}
        />
      );
    }

    if (tab === 'solicitudes') {
      return (
        <SolicitudesScreen
          recibidas={solicitudes.filter(s => s.rol === 'recibida')}
          enviadas={solicitudes.filter(s => s.rol === 'enviada')}
          avisos={avisos}
          onAceptar={aceptarSolicitud}
          onRechazar={rechazarSolicitud}
          onDevolver={marcarDevuelto}
          onCalificar={manejarCalificacion}
          onIrAPublicar={() => setTab('publicar')}
        />
      );
    }

    if (tab === 'perfil') {
      return (
        <FlatList
          key="lista-perfil"
          data={misObjetos}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.listaPerfil}
          refreshControl={
            <RefreshControl refreshing={cargando} onRefresh={cargarTodo} />
          }
          ListHeaderComponent={
            <View>
              <Text style={styles.placeholderTitulo}>{sesion?.usuario.nombre}</Text>
              <Text style={styles.placeholderTexto}>{sesion?.usuario.correo}</Text>
              <Text style={styles.placeholderTexto}>
                Barrio: {sesion?.usuario.barrio}
              </Text>
              <Text style={styles.seccion}>Calificación de vecinos</Text>
              {resumenCalificacion.totalCalificaciones > 0 ? (
                <Text style={styles.calificacionPerfil}>
                  {dibujarEstrellas(resumenCalificacion.promedioCalificacion)}{'  '}
                  {resumenCalificacion.promedioCalificacion.toFixed(1)} de 5 · {resumenCalificacion.totalCalificaciones}{' '}
                  {resumenCalificacion.totalCalificaciones === 1 ? 'calificación' : 'calificaciones'}
                </Text>
              ) : (
                <Text style={styles.placeholderTexto}>Aún no tienes calificaciones.</Text>
              )}

              <Text style={styles.seccion}>Mis publicaciones</Text>

              {misObjetos.length > 0 ? (
                <Text style={styles.placeholderTexto}>
                  Toca un objeto para ver su detalle y cambiar el estado.
                </Text>
              ) : null}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.vacioPerfil}>
              <Text style={styles.vacioPerfilTexto}>
                Todavía no has publicado ningún objeto.
              </Text>

              <Pressable
                onPress={() => setTab('publicar')}
                accessibilityRole="button"
                style={styles.botonPublicar}>
                <Text style={styles.textoBotonPublicar}>Publicar un objeto</Text>
              </Pressable>
            </View>
          }
          renderItem={({item}) => (
            <Pressable
              onPress={() => abrirDetalle(item)}
              accessibilityRole="button"
              accessibilityLabel={`Ver detalle de ${item.nombre}, estado ${item.estado}`}
              style={styles.filaPublicacion}>
              {item.fotos && item.fotos.length > 0 ? (
                <Image source={{uri: item.fotos[0]}} style={styles.fotoFila} />
              ) : (
                <View style={[styles.fotoFila, {backgroundColor: item.color}]} />
              )}

              <View style={styles.infoFila}>
                <Text style={styles.nombreFila}>{item.nombre}</Text>

                <Text
                  style={[
                    styles.etiqueta,
                    item.estado === 'Prestado'
                      ? styles.prestado
                      : item.estado === 'Intercambiado'
                      ? styles.intercambiado
                      : styles.disponible,
                  ]}>
                  {item.estado}
                </Text>
              </View>

              <Text style={styles.flecha}>›</Text>
            </Pressable>
          )}
        />
      );
    }



    return (
      <FlatList
        key="lista-catalogo"
        data={filtrados}
        keyExtractor={item => item.id}
        numColumns={2}
        columnWrapperStyle={styles.fila}
        contentContainerStyle={styles.lista}
        refreshControl={
          <RefreshControl refreshing={cargando} onRefresh={cargarTodo} />
        }
               ListEmptyComponent={
          buscando || cargando ? (
            <Text style={styles.vacio}>Buscando objetos…</Text>
          ) : errorBusqueda ? (
            <Text style={styles.vacio}>{errorBusqueda}</Text>
          ) : hayFiltros ? (
            // HU08: mensaje claro cuando no hay resultados
            <View style={styles.vacioBusqueda}>
              <Text style={styles.vacioTitulo}>Sin resultados</Text>
              <Text style={[styles.vacio, styles.vacioTexto]}>
                No encontramos objetos
                {busqueda.trim() ? ` que coincidan con "${busqueda.trim()}"` : ''}
                {' '}con los filtros elegidos. Prueba con otra palabra o limpia los
                filtros.
              </Text>
              <Pressable style={styles.botonLimpiar} onPress={limpiarFiltros}>
                <Text style={styles.botonLimpiarTexto}>Limpiar filtros</Text>
              </Pressable>
            </View>
          ) : (
            <Text style={styles.vacio}>
              Todavía no hay objetos publicados en tu comunidad.
            </Text>
          )
        }
        renderItem={({item}) => (
          <Pressable
            style={styles.tarjeta}
            onPress={() => alTocarObjeto(item)}
            accessibilityRole="button"
            accessibilityLabel={`${item.nombre}, ${item.tipo}, ${item.estado}`}>
            {item.fotos && item.fotos.length > 0 ? (
              <Image source={{uri: item.fotos[0]}} style={styles.imagen} />
            ) : (
              <View style={[styles.imagen, {backgroundColor: item.color}]}>
                <Text style={styles.letra}>{item.nombre.charAt(0)}</Text>
              </View>
            )}

            <View style={styles.cuerpo}>
              <Text style={styles.nombre}>{item.nombre}</Text>

              <Text style={styles.lugar}>
                {item.barrio}
                {item.esMio ? ' · Tuyo' : ` · ${item.dueno.nombre}`}
              </Text>
              {item.dueno.promedioCalificacion || item.dueno.totalCalificaciones ? (
                <Text style={styles.calificacionTarjeta}>
                  ★ {item.dueno.promedioCalificacion?.toFixed(1) || '0.0'}
                  {item.dueno.totalCalificaciones
                    ? ` · ${item.dueno.totalCalificaciones} ${item.dueno.totalCalificaciones === 1 ? 'calificación' : 'calificaciones'}`
                    : ''}
                </Text>
              ) : null}

              <View style={styles.filaEtiquetas}>
                <Text
                  style={[
                    styles.etiqueta,
                    item.tipo === 'Préstamo' ? styles.prestamo : styles.trueque,
                  ]}>
                  {item.tipo}
                </Text>

                {item.estado !== 'Disponible' ? (
                  <Text
                    style={[
                      styles.etiqueta,
                      item.estado === 'Prestado'
                        ? styles.prestado
                        : styles.intercambiado,
                    ]}>
                    {item.estado}
                  </Text>
                ) : null}
              </View>
            </View>
          </Pressable>
        )}
      />
    );
  };

  return (
    <View style={styles.pantalla}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.encabezado}>
        <View style={styles.filaSuperior}>
          <Text style={styles.logo}>
            Share<Text style={styles.logoAcento}>Hood</Text>
          </Text>

          <Pressable onPress={manejarCerrarSesion} hitSlop={10}>
            <Text style={styles.salir}>Cerrar sesión</Text>
          </Pressable>
        </View>

        {tab === 'catalogo' ? (
          <>
            <Text style={styles.saludo}>
              Hola, {sesion?.usuario.nombre.split(' ')[0] || 'vecino'}
            </Text>

            <Text style={styles.titulo}>¿Qué necesitas hoy?</Text>

            <TextInput
              style={styles.buscador}
              placeholder="Buscar taladro, carpa, libros…"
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

                        {/* HU08 - filtro por tipo */}
            <View style={styles.filaFiltros}>
              {TIPOS_FILTRO.map(t => (
                <TouchableOpacity
                  key={t}
                  onPress={() => setTipoFiltro(t)}
                  style={[styles.chip, tipoFiltro === t && styles.chipActivo]}>
                  <Text
                    style={[
                      styles.chipTexto,
                      tipoFiltro === t && styles.chipTextoActivo,
                    ]}>
                    {t === 'Todos' ? 'Todo tipo' : t}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* HU08 - filtro por barrio */}
            <TextInput
              style={styles.buscadorBarrio}
              placeholder="Filtrar por barrio (ej. El Ingenio)"
              placeholderTextColor="#7A9B97"
              value={barrioFiltro}
              onChangeText={setBarrioFiltro}
            />

            <View style={styles.filaResultado}>
              <Text style={styles.subtitulo}>
                {buscando
                  ? 'Buscando…'
                  : `${filtrados.length} objeto${filtrados.length === 1 ? '' : 's'} encontrado${filtrados.length === 1 ? '' : 's'}`}

              </Text>

              {/* HU08 - botón para limpiar los filtros */}
              {hayFiltros ? (
                <Pressable onPress={limpiarFiltros} hitSlop={10}>
                  <Text style={styles.limpiar}>Limpiar filtros</Text>
                </Pressable>
              ) : null}
            </View>
          </>
        ) : null}
      </View>

      {renderContenido()}

      <View style={styles.barraTabs}>
        {TABS.map(t => (
          <TouchableOpacity
            key={t.id}
            style={styles.tab}
            onPress={() => setTab(t.id)}
            accessibilityRole="button"
            accessibilityState={{selected: tab === t.id}}>
            <View style={[styles.icono, tab === t.id && styles.iconoActivo]} />

            <Text
              style={[styles.tabTexto, tab === t.id && styles.tabTextoActivo]}>
              {t.nombre}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}


export default App;

const styles = StyleSheet.create({
  // ---- HU08 - Buscar y filtrar ----
  filaFiltros: {
    flexDirection: 'row',
    marginTop: 8,
  },
  buscadorBarrio: {
    height: 42,
    borderWidth: 1,
    borderColor: '#CCE7E2',
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    color: '#1F3D3A',
    fontSize: 14,
    marginTop: 10,
  },
  filaResultado: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  limpiar: {
    color: '#0F766E',
    fontSize: 14,
    fontWeight: '700',
    marginTop: 16,
    marginBottom: 10,
  },
  vacioBusqueda: {
    alignItems: 'center',
    paddingHorizontal: 24,
  },

  vacioTitulo: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F3D3A',
    marginTop: 32,
  },
  vacioTexto: {
    marginTop: 8,
  },
  botonLimpiar: {
    marginTop: 14,
    paddingHorizontal: 20,
    height: 44,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#0F766E',
    justifyContent: 'center',
  },
  botonLimpiarTexto: {
    color: '#0F766E',
    fontWeight: '700',
    fontSize: 15,
  },

  centrado: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F0FDFA',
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

  filaSuperior: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  logo: {
    fontSize: 22,
    fontWeight: '800',
    color: '#134E4A',
  },

  logoAcento: {
    color: '#14B8A6',
  },

  salir: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F766E',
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

  calificacionTarjeta: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A16207',
    marginTop: 5,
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

  disponible: {
    backgroundColor: '#DCFCE7',
    color: '#166534',
    marginLeft: 6,
  },

  prestado: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    marginLeft: 6,
  },

  intercambiado: {
    backgroundColor: '#E2E8F0',
    color: '#334155',
    marginLeft: 6,
  },

  filaEtiquetas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },

  seccion: {
    fontSize: 16,
    fontWeight: '700',
    color: '#134E4A',
    marginTop: 18,
    marginBottom: 6,
  },

  listaPerfil: {
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 24,
    flexGrow: 1,
  },

  vacioPerfil: {
    marginTop: 18,
    alignItems: 'center',
  },

  vacioPerfilTexto: {
    fontSize: 14,
    color: '#5B7A76',
    textAlign: 'center',
    marginBottom: 14,
  },

  botonPublicar: {
    height: 46,
    paddingHorizontal: 20,
    borderRadius: 11,
    backgroundColor: '#0F776F',
    alignItems: 'center',
    justifyContent: 'center',
  },

  textoBotonPublicar: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '700',
  },

  filaPublicacion: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DCEFEC',
    padding: 8,
    marginBottom: 10,
  },

  fotoFila: {
    width: 56,
    height: 56,
    borderRadius: 9,
    backgroundColor: '#DCEFEC',
  },

  infoFila: {
    flex: 1,
    marginLeft: 10,
  },

  nombreFila: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#134E4A',
  },

  flecha: {
    fontSize: 22,
    color: '#9DBBB7',
    marginRight: 4,
  },

  placeholderTitulo: {
    fontSize: 18,
    fontWeight: '700',
    color: '#134E4A',
    marginBottom: 6,
  },

  placeholderTexto: {
    fontSize: 14,
    color: '#5B7A76',
    marginBottom: 4,
  },

  calificacionPerfil: {
    fontSize: 14,
    fontWeight: '700',
    color: '#A16207',
    marginBottom: 6,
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

