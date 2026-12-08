import {useState} from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

import type {DatosObjeto} from '../services/objetos';

const CATEGORIAS = ['Herramientas', 'Hogar', 'Camping', 'Libros', 'Otros'];
const TIPOS: DatosObjeto['tipo'][] = ['Préstamo', 'Trueque'];
const COLORES = ['#14B8A6', '#F59E0B', '#0F766E', '#5EEAD4', '#2DD4BF'];
const MAX_FOTOS = 3;

type Props = {
  barrio: string;
  onPublicado: (datos: DatosObjeto) => Promise<boolean> | boolean;
  cargando?: boolean;
};

// Convierte las fotos elegidas en data URI para enviarlas a la API
function aDatos(assets: ImagePicker.ImagePickerAsset[]) {
  return assets.map(asset =>
    asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri,
  );
}

// HU04 - Publicar un objeto (1 a 3 fotos, nombre, categoría y tipo obligatorios)
export default function PublicarScreen({barrio, onPublicado, cargando = false}: Props) {
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [categoria, setCategoria] = useState('');
  const [tipo, setTipo] = useState<DatosObjeto['tipo'] | ''>('');
  const [fotos, setFotos] = useState<string[]>([]);

  const restantes = MAX_FOTOS - fotos.length;

  const agregarFotos = (uris: string[]) => {
    setFotos(actuales => [...actuales, ...uris].slice(0, MAX_FOTOS));
  };

  const quitarFoto = (uri: string) => {
    setFotos(actuales => actuales.filter(foto => foto !== uri));
  };

  const pedirPermiso = async (origen: 'camara' | 'galeria') => {
    const respuesta =
      origen === 'camara'
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!respuesta.granted) {
      Alert.alert(
        'Permiso necesario',
        origen === 'camara'
          ? 'Activa el permiso de cámara en Ajustes para poder tomar la foto.'
          : 'Activa el permiso de fotos en Ajustes para poder elegir imágenes.',
      );
      return false;
    }

    return true;
  };

  const avisarLimite = () => {
    if (restantes > 0) {
      return false;
    }
    Alert.alert('Límite alcanzado', `Puedes agregar hasta ${MAX_FOTOS} fotos.`);
    return true;
  };

  const tomarFoto = async () => {
    if (avisarLimite() || !(await pedirPermiso('camara'))) {
      return;
    }

    const resultado = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.5,
      base64: true,
    });

    if (!resultado.canceled) {
      agregarFotos(aDatos(resultado.assets));
    }
  };

  const elegirDeGaleria = async () => {
    if (avisarLimite() || !(await pedirPermiso('galeria'))) {
      return;
    }

    const resultado = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.5,
      base64: true,
      allowsMultipleSelection: true,
      selectionLimit: restantes,
    });

    if (!resultado.canceled) {
      agregarFotos(aDatos(resultado.assets));
    }
  };

  const publicar = async () => {
    if (cargando) {
      return;
    }

    if (fotos.length < 1) {
      Alert.alert('Faltan fotos', 'Agrega al menos 1 foto del objeto.');
      return;
    }

    if (!nombre.trim()) {
      Alert.alert('Falta el nombre', 'Escribe cómo se llama el objeto.');
      return;
    }

    if (!categoria) {
      Alert.alert('Falta la categoría', 'Elige una categoría para el objeto.');
      return;
    }

    if (!tipo) {
      Alert.alert('Falta el tipo', 'Indica si se presta o se cambia.');
      return;
    }

    const datos: DatosObjeto = {
      nombre: nombre.trim(),
      descripcion: descripcion.trim(),
      categoria,
      tipo,
      fotos,
      color: COLORES[Math.floor(Math.random() * COLORES.length)],
    };

    const publicada = await onPublicado(datos);
    if (!publicada) {
      return;
    }

    setNombre('');
    setDescripcion('');
    setCategoria('');
    setTipo('');
    setFotos([]);
  };

  return (
    <KeyboardAvoidingView
      style={styles.pantalla}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={styles.contenido}
        keyboardShouldPersistTaps="handled">
        <Text style={styles.titulo}>Publicar un objeto</Text>
        <Text style={styles.subtitulo}>
          Presta o intercambia algo con tus vecinos de {barrio || 'tu barrio'}.
        </Text>

        <View style={styles.filaEtiqueta}>
          <Text style={styles.etiqueta}>Fotos *</Text>
          <Text style={styles.contador}>
            {fotos.length} de {MAX_FOTOS}
          </Text>
        </View>
        <Text style={styles.ayuda}>De 1 a 3 fotos, desde la cámara o la galería.</Text>

        <View style={styles.filaFotos}>
          {fotos.map((uri, indice) => (
            <View key={uri} style={styles.cajaMiniatura}>
              <Image source={{uri}} style={styles.miniatura} />
              <Pressable
                onPress={() => quitarFoto(uri)}
                hitSlop={8}
                accessibilityRole="button"
                accessibilityLabel={`Quitar foto ${indice + 1}`}
                style={styles.quitar}>
                <Text style={styles.quitarTexto}>×</Text>
              </Pressable>
            </View>
          ))}

          {fotos.length < MAX_FOTOS ? (
            <>
              <Pressable
                onPress={tomarFoto}
                accessibilityRole="button"
                accessibilityLabel="Tomar foto con la cámara"
                style={styles.agregarFoto}>
                <Text style={styles.agregarIcono}>+</Text>
                <Text style={styles.agregarTexto}>Cámara</Text>
              </Pressable>

              <Pressable
                onPress={elegirDeGaleria}
                accessibilityRole="button"
                accessibilityLabel="Elegir foto de la galería"
                style={styles.agregarFoto}>
                <Text style={styles.agregarIcono}>+</Text>
                <Text style={styles.agregarTexto}>Galería</Text>
              </Pressable>
            </>
          ) : null}
        </View>

        <Text style={styles.etiqueta}>Nombre del objeto *</Text>
        <TextInput
          style={styles.campo}
          placeholder="Ej. Taladro Bosch"
          placeholderTextColor="#8A9A97"
          value={nombre}
          onChangeText={setNombre}
          accessibilityLabel="Nombre del objeto"
        />

        <Text style={styles.etiqueta}>Descripción</Text>
        <TextInput
          style={[styles.campo, styles.campoArea]}
          placeholder="Cuenta el estado, medidas o condiciones"
          placeholderTextColor="#8A9A97"
          value={descripcion}
          onChangeText={setDescripcion}
          multiline
          textAlignVertical="top"
          accessibilityLabel="Descripción del objeto"
        />

        <Text style={styles.etiqueta}>Categoría *</Text>
        <View style={styles.filaChips}>
          {CATEGORIAS.map(opcion => (
            <Pressable
              key={opcion}
              onPress={() => setCategoria(opcion)}
              accessibilityRole="button"
              accessibilityState={{selected: categoria === opcion}}
              style={[styles.chip, categoria === opcion ? styles.chipActivo : null]}>
              <Text
                style={[
                  styles.chipTexto,
                  categoria === opcion ? styles.chipTextoActivo : null,
                ]}>
                {opcion}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={styles.etiqueta}>Tipo *</Text>
        <View style={styles.filaChips}>
          {TIPOS.map(opcion => (
            <Pressable
              key={opcion}
              onPress={() => setTipo(opcion)}
              accessibilityRole="button"
              accessibilityState={{selected: tipo === opcion}}
              style={[styles.chip, tipo === opcion ? styles.chipActivo : null]}>
              <Text
                style={[styles.chipTexto, tipo === opcion ? styles.chipTextoActivo : null]}>
                {opcion}
              </Text>
            </Pressable>
          ))}
        </View>

        <Pressable
          onPress={publicar}
          disabled={cargando}
          accessibilityRole="button"
          style={({pressed}) => [
            styles.boton,
            (pressed || cargando) && styles.botonPresionado,
          ]}>
          {cargando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.textoBoton}>Publicar objeto</Text>
          )}
        </Pressable>

        <Text style={styles.ayudaFinal}>Los campos con * son obligatorios.</Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    backgroundColor: '#F2FBF8',
  },
  contenido: {
    paddingHorizontal: 22,
    paddingBottom: 28,
  },
  titulo: {
    color: '#123F3B',
    fontSize: 22,
    fontWeight: '700',
  },
  subtitulo: {
    color: '#536C68',
    fontSize: 14,
    marginTop: 4,
    marginBottom: 14,
  },
  filaEtiqueta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  etiqueta: {
    color: '#244A46',
    fontSize: 14,
    fontWeight: '600',
    marginTop: 14,
    marginBottom: 6,
  },
  contador: {
    color: '#0F776F',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  ayuda: {
    color: '#6A7C78',
    fontSize: 12.5,
  },
  ayudaFinal: {
    color: '#6A7C78',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 12,
  },
  filaFotos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  cajaMiniatura: {
    width: 84,
    height: 84,
    marginRight: 8,
    marginBottom: 8,
  },
  miniatura: {
    width: 84,
    height: 84,
    borderRadius: 12,
    backgroundColor: '#DCEFEC',
  },
  quitar: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#134E4A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  quitarTexto: {
    color: '#FFFFFF',
    fontSize: 16,
    lineHeight: 18,
    fontWeight: '700',
  },
  agregarFoto: {
    width: 84,
    height: 84,
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#9DBBB7',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    marginBottom: 8,
  },
  agregarIcono: {
    color: '#0F776F',
    fontSize: 22,
    fontWeight: '700',
  },
  agregarTexto: {
    color: '#0F776F',
    fontSize: 11,
    fontWeight: '600',
    marginTop: 2,
  },
  campo: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: '#D4E5E0',
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#183B37',
    fontSize: 15,
  },
  campoArea: {
    minHeight: 82,
  },
  filaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#CCE7E3',
    backgroundColor: '#FFFFFF',
    marginRight: 8,
    marginBottom: 8,
  },
  chipActivo: {
    backgroundColor: '#0F776F',
    borderColor: '#0F776F',
  },
  chipTexto: {
    fontSize: 13,
    color: '#134E4A',
  },
  chipTextoActivo: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  boton: {
    height: 50,
    borderRadius: 11,
    backgroundColor: '#0F776F',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
  },
  botonPresionado: {
    opacity: 0.8,
  },
  textoBoton: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

