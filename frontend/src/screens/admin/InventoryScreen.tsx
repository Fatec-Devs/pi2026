import React, { useEffect, useState } from 'react';
import {
  Alert,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { inventoryService } from '../../services/inventory.service';
import { InventoryItem } from '../../types/domain';
import { TopSafeArea } from '../../components/common/TopSafeArea';

const emptyForm = {
  name: '',
  sku: '',
  unit: 'un',
  quantity: '0',
  minStock: '0',
  unitCost: '0',
};

export default function InventoryScreen() {
  const router = useRouter();
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [adjustItem, setAdjustItem] = useState<InventoryItem | null>(null);
  const [adjustQuantity, setAdjustQuantity] = useState('');
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    try {
      setItems(await inventoryService.list());
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Erro ao carregar estoque');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  function openCreate() {
    setEditing(null);
    setForm(emptyForm);
    setModalVisible(true);
  }

  function openEdit(item: InventoryItem) {
    setEditing(item);
    setForm({
      name: item.name,
      sku: item.sku,
      unit: item.unit,
      quantity: String(item.quantity),
      minStock: String(item.minStock),
      unitCost: String(item.unitCost),
    });
    setModalVisible(true);
  }

  async function save() {
    if (!form.name.trim() || !form.sku.trim()) {
      Alert.alert('Atenção', 'Nome e SKU são obrigatórios.');
      return;
    }
    const payload = {
      name: form.name.trim(),
      sku: form.sku.trim(),
      unit: form.unit.trim() || 'un',
      quantity: Number(form.quantity),
      minStock: Number(form.minStock),
      unitCost: Number(form.unitCost),
    };
    if ([payload.quantity, payload.minStock, payload.unitCost].some((value) => Number.isNaN(value) || value < 0)) {
      Alert.alert('Atenção', 'Quantidades e custos devem ser números não negativos.');
      return;
    }
    try {
      if (editing) await inventoryService.update(editing.id, payload);
      else await inventoryService.create(payload);
      setModalVisible(false);
      await load();
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Erro ao salvar item');
    }
  }

  async function adjust() {
    if (!adjustItem) return;
    const quantity = Number(adjustQuantity);
    if (!Number.isFinite(quantity) || quantity === 0) {
      Alert.alert('Atenção', 'Informe uma quantidade diferente de zero.');
      return;
    }
    try {
      await inventoryService.adjust(adjustItem.id, quantity);
      setAdjustItem(null);
      setAdjustQuantity('');
      await load();
    } catch (error) {
      Alert.alert('Erro', error instanceof Error ? error.message : 'Erro ao ajustar estoque');
    }
  }

  function confirmDelete(item: InventoryItem) {
    Alert.alert('Excluir item', `Excluir ${item.name}?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: async () => {
          await inventoryService.remove(item.id);
          await load();
        },
      },
    ]);
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}><Text style={styles.back}>‹ Voltar</Text></TouchableOpacity>
        <Text style={styles.title}>Estoque</Text>
        <TouchableOpacity onPress={openCreate} style={styles.addButton}><Text style={styles.addText}>+ Novo</Text></TouchableOpacity>
      </View>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} />}
        contentContainerStyle={styles.content}
      >
        {loading && <Text style={styles.message}>Carregando...</Text>}
        {!loading && items.length === 0 && <Text style={styles.message}>Nenhum item cadastrado.</Text>}
        {items.map((item) => (
          <View key={item.id} style={[styles.card, item.quantity <= item.minStock && styles.lowStock]}>
            <View style={styles.cardTop}>
              <View style={{ flex: 1 }}>
                <Text style={styles.itemName}>{item.name}</Text>
                <Text style={styles.itemMeta}>{item.sku} · {item.unit}</Text>
              </View>
              <Text style={styles.quantity}>{item.quantity} {item.unit}</Text>
            </View>
            <Text style={styles.stockMeta}>Mínimo: {item.minStock} · Custo: R$ {Number(item.unitCost).toFixed(2)}</Text>
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => openEdit(item)} style={styles.action}><Text style={styles.actionText}>Editar</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => { setAdjustItem(item); setAdjustQuantity(''); }} style={styles.action}><Text style={styles.actionText}>Ajustar</Text></TouchableOpacity>
              <TouchableOpacity onPress={() => confirmDelete(item)} style={styles.actionDanger}><Text style={styles.dangerText}>Excluir</Text></TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      <Modal visible={modalVisible} animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <TopSafeArea modal>
        <ScrollView contentContainerStyle={styles.modal}>
          <Text style={styles.modalTitle}>{editing ? 'Editar item' : 'Novo item'}</Text>
          {([
            ['name', 'Nome'],
            ['sku', 'SKU'],
            ['unit', 'Unidade'],
            ['quantity', 'Quantidade'],
            ['minStock', 'Estoque mínimo'],
            ['unitCost', 'Custo unitário'],
          ] as const).map(([key, label]) => (
            <View key={key} style={styles.field}>
              <Text style={styles.label}>{label}</Text>
              <TextInput
                style={styles.input}
                value={form[key]}
                onChangeText={(value) => setForm((current) => ({ ...current, [key]: value }))}
                keyboardType={key === 'quantity' || key === 'minStock' || key === 'unitCost' ? 'decimal-pad' : 'default'}
              />
            </View>
          ))}
          <TouchableOpacity onPress={save} style={styles.saveButton}><Text style={styles.saveText}>Salvar</Text></TouchableOpacity>
          <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.cancelButton}><Text style={styles.cancelText}>Cancelar</Text></TouchableOpacity>
        </ScrollView>
        </TopSafeArea>
      </Modal>

      <Modal visible={adjustItem !== null} transparent animationType="fade" onRequestClose={() => setAdjustItem(null)}>
        <View style={styles.overlay}>
          <View style={styles.adjustModal}>
            <Text style={styles.modalTitle}>Ajustar {adjustItem?.name}</Text>
            <Text style={styles.label}>Quantidade (+ entrada / - saída)</Text>
            <TextInput style={styles.input} value={adjustQuantity} onChangeText={setAdjustQuantity} keyboardType="decimal-pad" />
            <TouchableOpacity onPress={adjust} style={styles.saveButton}><Text style={styles.saveText}>Confirmar ajuste</Text></TouchableOpacity>
            <TouchableOpacity onPress={() => setAdjustItem(null)} style={styles.cancelButton}><Text style={styles.cancelText}>Cancelar</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f7f7f5' },
  header: { height: 64, backgroundColor: '#fff', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, borderBottomWidth: 1, borderBottomColor: '#e5e7eb' },
  back: { color: '#2563eb', fontSize: 16, width: 70 },
  title: { flex: 1, textAlign: 'center', fontSize: 18, fontWeight: '700' },
  addButton: { width: 70, alignItems: 'flex-end' },
  addText: { color: '#2563eb', fontWeight: '600' },
  content: { padding: 16, gap: 10 },
  message: { textAlign: 'center', color: '#6b7280', padding: 24 },
  card: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#e5e7eb', padding: 14 },
  lowStock: { borderColor: '#ef4444', backgroundColor: '#fef2f2' },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  itemName: { fontSize: 16, fontWeight: '700', color: '#111827' },
  itemMeta: { color: '#6b7280', marginTop: 2 },
  quantity: { fontSize: 16, fontWeight: '700', color: '#111827' },
  stockMeta: { color: '#6b7280', marginTop: 8 },
  actions: { flexDirection: 'row', gap: 8, marginTop: 12 },
  action: { backgroundColor: '#eff6ff', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  actionText: { color: '#1d4ed8', fontWeight: '600' },
  actionDanger: { backgroundColor: '#fef2f2', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 8 },
  dangerText: { color: '#b91c1c', fontWeight: '600' },
  modal: { padding: 20, backgroundColor: '#fff', minHeight: '100%' },
  modalTitle: { fontSize: 20, fontWeight: '700', marginBottom: 18, color: '#111827' },
  field: { marginBottom: 12 },
  label: { color: '#374151', marginBottom: 6, fontWeight: '500' },
  input: { borderWidth: 1, borderColor: '#d1d5db', borderRadius: 8, paddingHorizontal: 12, paddingVertical: 10, color: '#111827' },
  saveButton: { backgroundColor: '#2563eb', borderRadius: 8, paddingVertical: 13, alignItems: 'center', marginTop: 8 },
  saveText: { color: '#fff', fontWeight: '700' },
  cancelButton: { borderRadius: 8, paddingVertical: 13, alignItems: 'center', marginTop: 8 },
  cancelText: { color: '#4b5563', fontWeight: '600' },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,.45)', justifyContent: 'center', padding: 20 },
  adjustModal: { backgroundColor: '#fff', borderRadius: 12, padding: 16 },
});
