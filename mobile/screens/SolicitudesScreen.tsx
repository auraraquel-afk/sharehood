import {useState} from 'react';
import {ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View} from 'react-native';

import type {Aviso} from '../services/notificaciones';
import type {EstadoSolicitud, Solicitud} from '../services/solicitudes';

const COLORES_ESTADO: Record<EstadoSolicitud, {color: string; fondo: string}> = {
  Pendiente: {color: '#92400E', fondo: '#FEF3C7'},
  Aceptada: {color: '#1E40AF', fondo: '#DBEAFE'},
  Rechazada: {color: '#991B1B', fondo: '#FEE2E2'},
  Devuelto: {color: '#166534', fondo: '#DCFCE7'},
};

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
  recibidas: Solicitud[];
  enviadas: Solicitud[];
  avisos: Aviso[];
  onAceptar: (solicitud: Solicitud) => void;
  onRechazar: (solicitud: Solicitud) => void;
  onDevolver: (solicitud: Solicitud) => void;
  onCalificar: (solicitud: Solicitud, estrellas: number, comentario: string) => Promise<void>;
  onIrAPublicar: () => void;
};

type FilaProps = {
  solicitud: Solicitud;
  recibida: boolean;
  onAceptar: (solicitud: Solicitud) => void;
  onRechazar: (solicitud: Solicitud) => void;
  onDevolver: (solicitud: Solicitud) => void;
  onCalificar: (solicitud: Solicitud) => void;
};

function Fila({solicitud, recibida, onAceptar, onRechazar, onDevolver, onCalificar}: FilaProps) {
  const colores = COLORES_ESTADO[solicitud.estado] ?? COLORES_ESTADO.Pendiente;

  return (
    <View style={styles.fila}>
      {solicitud.objeto.foto ? (
        <Image source={{uri: solicitud.objeto.foto}} style={styles.foto} />
      ) : (
        <View style={[styles.foto, {backgroundColor: solicitud.objeto.color}]} />
      )}

      <View style={styles.info}>
        <Text style={styles.objeto}>{solicitud.objeto.nombre}</Text>
        <Text style={styles.detalle}>
          {recibida ? 'De' : 'Para'} {solicitud.vecino} · {solicitud.tipo}
        </Text>
        <Text style={styles.detalle}>{formatearFecha(solicitud.fecha)}</Text>

        {solicitud.fechaDevolucion ? (
          <Text style={styles.devolucion}>
            Devolver antes del {formatearFecha(solicitud.fechaDevolucion)}
          </Text>
        ) : null}

        <Text
          style={[
            styles.chipEstado,
            {backgroundColor: colores.fondo, color: colores.color},
          ]}>
          {solicitud.estado}
        </Text>
      </View>

      {recibida && solicitud.estado === 'Pendiente' ? (
        <View style={styles.acciones}>
          <Pressable
            onPress={() => onAceptar(solicitud)}
            accessibilityRole="button"
            style={styles.accion}>
            <Text style={styles.accionTexto}>Aceptar</Text>
          </Pressable>
          <Pressable
            onPress={() => onRechazar(solicitud)}
            accessibilityRole="button"
            style={styles.accion}>
            <Text style={styles.accionTexto}>Rechazar</Text>
          </Pressable>
        </View>
      ) : null}

      {recibida && solicitud.estado === 'Aceptada' ? (
        <View style={styles.acciones}>
          <Pressable
            onPress={() => onDevolver(solicitud)}
            accessibilityRole="button"
            style={styles.accion}>
            <Text style={styles.accionTexto}>Marcar devuelto</Text>
          </Pressable>
        </View>
      ) : null}

      {!recibida && solicitud.estado === 'Devuelto' ? (
        <View style={styles.acciones}>
          {solicitud.calificada ? (
            <Text style={styles.calificada}>Calificado ✓</Text>
          ) : (
            <Pressable onPress={() => onCalificar(solicitud)} accessibilityRole="button" style={styles.accion}>
              <Text style={styles.accionTexto}>Calificar vecino</Text>
            </Pressable>
          )}
        </View>
      ) : null}
    </View>
  );
}

// HU12 - Historial de solicitudes enviadas y recibidas, con devolución
export default function SolicitudesScreen({
  recibidas,
  enviadas,
  avisos,
  onAceptar,
  onRechazar,
  onDevolver,
  onCalificar,
  onIrAPublicar,
}: Props) {
  const [solicitudCalificar, setSolicitudCalificar] = useState<Solicitud | null>(null);
  const [estrellas, setEstrellas] = useState(5);
  const [comentario, setComentario] = useState('');
  const [guardando, setGuardando] = useState(false);

  const abrirCalificacion = (solicitud: Solicitud) => {
    setSolicitudCalificar(solicitud);
    setEstrellas(5);
    setComentario('');
  };

  const enviarCalificacion = async () => {
    if (!solicitudCalificar || guardando) return;
    setGuardando(true);
    try {
      await onCalificar(solicitudCalificar, estrellas, comentario.trim());
      setSolicitudCalificar(null);
    } catch {
      // La pantalla principal muestra el mensaje de error.
    } finally {
      setGuardando(false);
    }
  };

  return (
    <>
    <ScrollView contentContainerStyle={styles.contenido}>
      <Text style={styles.titulo}>Solicitudes</Text>
      <Text style={styles.subtitulo}>
        Lleva el control de lo que prestas y de lo que pides.
      </Text>

      <Text style={styles.seccion}>Recordatorios</Text>

      {avisos.length === 0 ? (
        <Text style={styles.vacio}>
          Sin recordatorios por ahora. Aquí aparecen un día antes de cada
          devolución y cuando se atrasa.
        </Text>
      ) : (
        avisos.map(aviso => (
          <View
            key={`aviso-${aviso.id}`}
            style={[
              styles.avisoFila,
              aviso.tipo === 'atraso' && styles.avisoAtrasado,
            ]}>
            <Text style={styles.avisoIcono}>
              {aviso.tipo === 'atraso' ? '⏰' : '🔔'}
            </Text>

            <View style={styles.avisoInfo}>
              <Text style={styles.avisoObjeto}>{aviso.objeto.nombre}</Text>
              <Text style={styles.avisoTexto}>
                Dueño: {aviso.dueno} ·{' '}
                {aviso.tipo === 'atraso'
                  ? `Venció el ${formatearFecha(aviso.fechaDevolucion)}`
                  : `Vence el ${formatearFecha(aviso.fechaDevolucion)}`}
              </Text>
              <Text style={styles.avisoTexto}>
                {aviso.rol === 'recibida'
                  ? 'Tú lo prestaste'
                  : 'Tú lo pediste'}
              </Text>
            </View>
          </View>
        ))
      )}

      <Text style={styles.seccion}>Recibidas</Text>

      {recibidas.length === 0 ? (
        <>
          <Text style={styles.vacio}>
            Aún no tienes solicitudes recibidas.
          </Text>
          <Pressable onPress={onIrAPublicar} accessibilityRole="button">
            <Text style={styles.aviso}>
              Publica un objeto para que otros vecinos puedan solicitarlo.
            </Text>
          </Pressable>
        </>
      ) : (
        recibidas.map(solicitud => (
          <Fila
            key={solicitud.id}
            solicitud={solicitud}
            recibida
            onAceptar={onAceptar}
            onRechazar={onRechazar}
            onDevolver={onDevolver}
            onCalificar={abrirCalificacion}
          />
        ))
      )}

      <Text style={styles.seccion}>Enviadas</Text>

      {enviadas.length === 0 ? (
        <Text style={styles.vacio}>
          Aún no has solicitado nada. Toca un objeto del catálogo para
          solicitarlo.
        </Text>
      ) : (
        enviadas.map(solicitud => (
          <Fila
            key={solicitud.id}
            solicitud={solicitud}
            recibida={false}
            onAceptar={onAceptar}
            onRechazar={onRechazar}
            onDevolver={onDevolver}
            onCalificar={abrirCalificacion}
          />
        ))
      )}
    </ScrollView>
    <Modal visible={Boolean(solicitudCalificar)} transparent animationType="fade" onRequestClose={() => setSolicitudCalificar(null)}>
      <View style={styles.fondoModal}>
        <View style={styles.modal}>
          <Text style={styles.tituloModal}>Califica a {solicitudCalificar?.vecino}</Text>
          <Text style={styles.detalleModal}>¿Cómo fue tu experiencia con este vecino?</Text>
          <View style={styles.estrellas}>
            {[1, 2, 3, 4, 5].map(valor => (
              <Pressable key={valor} onPress={() => setEstrellas(valor)} accessibilityRole="button" accessibilityLabel={`${valor} estrellas`}>
                <Text style={[styles.estrella, valor <= estrellas && styles.estrellaActiva]}>{valor <= estrellas ? '★' : '☆'}</Text>
              </Pressable>
            ))}
          </View>
          <TextInput
            value={comentario}
            onChangeText={setComentario}
            placeholder="Comentario (opcional)"
            placeholderTextColor="#78918D"
            maxLength={500}
            multiline
            textAlignVertical="top"
            style={styles.campoComentario}
          />
          <Text style={styles.contador}>{comentario.length}/500</Text>
          <View style={styles.botonesModal}>
            <Pressable disabled={guardando} onPress={() => setSolicitudCalificar(null)} style={styles.botonSecundario}>
              <Text style={styles.accionTexto}>Cancelar</Text>
            </Pressable>
            <Pressable disabled={guardando} onPress={enviarCalificacion} style={styles.botonEnviar}>
              {guardando ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.botonEnviarTexto}>Enviar</Text>}
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  contenido: {
    paddingHorizontal: 22,
    paddingTop: 16,
    paddingBottom: 28,
  },
  titulo: {
    fontSize: 22,
    fontWeight: '700',
    color: '#134E4A',
  },
  subtitulo: {
    fontSize: 14,
    color: '#536C68',
    marginTop: 4,
    marginBottom: 14,
  },
  aviso: {
    fontSize: 12.5,
    color: '#0F776F',
    fontWeight: '600',
    marginTop: 6,
    marginBottom: 4,
  },
  seccion: {
    fontSize: 16,
    fontWeight: '700',
    color: '#134E4A',
    marginTop: 20,
    marginBottom: 8,
  },
  vacio: {
    fontSize: 13.5,
    color: '#5B7A76',
    marginBottom: 4,
  },
  avisoFila: {
    flexDirection: 'row',
    backgroundColor: '#FFFBEB',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: 10,
    marginBottom: 8,
  },
  avisoAtrasado: {
    backgroundColor: '#FEE2E2',
    borderColor: '#FCA5A5',
  },
  avisoIcono: {
    fontSize: 18,
    marginRight: 8,
  },
  avisoInfo: {
    flex: 1,
  },
  avisoObjeto: {
    fontSize: 14,
    fontWeight: '700',
    color: '#134E4A',
  },
  avisoTexto: {
    fontSize: 12,
    color: '#5B7A76',
    marginTop: 1,
  },
  devolucion: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F776E',
    marginTop: 2,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#DCEFEC',
    padding: 8,
    marginBottom: 10,
  },
  foto: {
    width: 52,
    height: 52,
    borderRadius: 9,
    backgroundColor: '#DCEFEC',
  },
  info: {
    flex: 1,
    marginLeft: 10,
  },
  objeto: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#134E4A',
  },
  detalle: {
    fontSize: 12,
    color: '#5B7A76',
    marginTop: 1,
  },
  chipEstado: {
    alignSelf: 'flex-start',
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
    marginTop: 6,
    overflow: 'hidden',
  },
  acciones: {
    marginLeft: 6,
    alignItems: 'flex-end',
  },
  accion: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 9,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#CCE7E3',
    marginBottom: 6,
  },
  accionTexto: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0F776F',
  },
  calificada: {fontSize: 11.5, fontWeight: '700', color: '#166534', marginTop: 8},
  fondoModal: {flex: 1, backgroundColor: 'rgba(0,0,0,0.42)', justifyContent: 'center', padding: 22},
  modal: {backgroundColor: '#FFFFFF', borderRadius: 18, padding: 20},
  tituloModal: {fontSize: 19, fontWeight: '700', color: '#134E4A'},
  detalleModal: {fontSize: 13, color: '#5B7A76', marginTop: 6},
  estrellas: {flexDirection: 'row', justifyContent: 'center', marginVertical: 18, gap: 8},
  estrella: {fontSize: 38, color: '#CBD5D1'},
  estrellaActiva: {color: '#F59E0B'},
  campoComentario: {minHeight: 92, borderWidth: 1, borderColor: '#CCE7E3', borderRadius: 10, padding: 11, color: '#134E4A'},
  contador: {textAlign: 'right', color: '#78918D', fontSize: 11, marginTop: 4},
  botonesModal: {flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 16},
  botonSecundario: {paddingVertical: 10, paddingHorizontal: 14, borderRadius: 9, backgroundColor: '#F0FDFA'},
  botonEnviar: {minWidth: 88, alignItems: 'center', paddingVertical: 10, paddingHorizontal: 18, borderRadius: 9, backgroundColor: '#0F776F'},
  botonEnviarTexto: {color: '#FFFFFF', fontWeight: '700'},
});

