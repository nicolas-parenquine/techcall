import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import * as Notifications from 'expo-notifications';
import { db, ALUNO_ID } from '../firebase/config';

type Chamado = {
  description: string;
  photoUri?: string | null;
  address?: string | null;
  status: string;
  slaNotificationId?: string;
};

export default function CallDetailScreen({ route }: any) {
  const { chamadoId } = route.params;
  const [chamado, setChamado] = useState<Chamado | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function carregarChamado() {
      setLoading(true);
      try {
        const docRef = doc(db, 'alunos', ALUNO_ID, 'chamados', chamadoId);
        const snapshot = await getDoc(docRef);

        if (snapshot.exists()) {
          setChamado(snapshot.data() as Chamado);
        } else {
          Alert.alert('Aviso', 'Chamado não encontrado.');
        }
      } catch (error) {
        Alert.alert('Erro', 'Não foi possível carregar os dados do chamado.');
      } finally {
        setLoading(false);
      }
    }

    carregarChamado();
  }, [chamadoId]);

  async function mudarStatus(novoStatus: string) {
    try {
      const docRef = doc(db, 'alunos', ALUNO_ID, 'chamados', chamadoId);

      await updateDoc(docRef, { status: novoStatus });

      // Se o chamado foi atendido a tempo,
      // cancela o alerta de SLA que ainda não disparou
      if (
        (novoStatus === 'atendendo' || novoStatus === 'cancelado') &&
        chamado?.slaNotificationId
      ) {
        await Notifications.cancelScheduledNotificationAsync(chamado.slaNotificationId);
      }

      setChamado((atual) => (atual ? { ...atual, status: novoStatus } : null));
    } catch (error) {
      Alert.alert('Erro', 'Não foi possível atualizar o status do chamado.');
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  if (!chamado) {
    return (
      <View style={styles.center}>
        <Text style={styles.emptyText}>Chamado não encontrado.</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.label}>Status</Text>
        <Text style={styles.status}>{chamado.status}</Text>

        <Text style={styles.label}>Descrição</Text>
        <Text style={styles.value}>{chamado.description}</Text>

        {chamado.address ? (
          <>
            <Text style={styles.label}>Localização</Text>
            <Text style={styles.value}>{chamado.address}</Text>
          </>
        ) : null}

        {chamado.photoUri ? (
          <>
            <Text style={styles.label}>Foto do equipamento</Text>
            <Image source={{ uri: chamado.photoUri }} style={styles.photo} />
          </>
        ) : null}
      </View>

      {chamado.status === 'aberto' && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.button, styles.attendButton]}
            onPress={() => mudarStatus('atendendo')}
          >
            <Text style={styles.buttonText}>Iniciar Atendimento</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.cancelButton]}
            onPress={() => mudarStatus('cancelado')}
          >
            <Text style={styles.buttonText}>Cancelar Chamado</Text>
          </TouchableOpacity>
        </View>
      )}

      {chamado.status === 'atendendo' && (
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.button, styles.finishButton]}
            onPress={() => mudarStatus('concluido')}
          >
            <Text style={styles.buttonText}>Concluir Chamado</Text>
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { padding: 20, paddingBottom: 40 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyText: { color: '#666', fontSize: 16 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    borderWidth: 1,
    borderColor: '#eee',
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    color: '#777',
    textTransform: 'uppercase',
    marginTop: 12,
    marginBottom: 4,
  },
  status: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1565c0',
    textTransform: 'uppercase',
  },
  value: { fontSize: 16, color: '#222' },
  photo: { width: '100%', height: 220, borderRadius: 8, marginTop: 4 },
  actions: { marginTop: 20, gap: 12 },
  button: { borderRadius: 8, padding: 14, alignItems: 'center' },
  attendButton: { backgroundColor: '#1565c0' },
  finishButton: { backgroundColor: '#2e7d32' },
  cancelButton: { backgroundColor: '#d32f2f' },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
});