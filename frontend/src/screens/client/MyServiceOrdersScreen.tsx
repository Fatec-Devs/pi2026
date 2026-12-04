import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  FlatList,
  RefreshControl,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Modal,
} from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import { ServiceOrderCard } from '../../components/cards/ServiceOrderCard';
import { Loading } from '../../components/common/Loading';
import { EmptyState } from '../../components/common/EmptyState';
import { serviceOrderService } from '../../services/serviceOrder.service';
import clientService from '../../services/clientService';
import { ServiceOrder } from '../../types/domain';
import { TopSafeArea } from '../../components/common/TopSafeArea';

const STATUS_OPTIONS = ['ALL', 'ORCAMENTO', 'APROVADO', 'EM_EXECUCAO', 'CONCLUIDO'] as const;

export function MyServiceOrdersScreen() {
  const { user } = useAuth();
  const [serviceOrders, setServiceOrders] = useState<ServiceOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<(typeof STATUS_OPTIONS)[number]>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<ServiceOrder | null>(null);

  // Carrega ordens ao montar
  useEffect(() => {
    loadServiceOrders();
  }, [user]);

  const loadServiceOrders = async () => {
    try {
      setError('');
      
      // Admins veem todas as ordens, clientes veem apenas as suas
      if (user?.role === 'ADMIN') {
        const serviceOrders = await serviceOrderService.list();
        setServiceOrders(serviceOrders || []);
      } else {
        // Clientes precisam buscar seu clientId primeiro
        const client = await clientService.getMe();
        if (!client) {
          setError('Você não possui um cadastro de cliente. Por favor, entre em contato com o suporte.');
          setServiceOrders([]);
          return;
        }
        const data = await serviceOrderService.getClientHistory(client._id);
        setServiceOrders(data || []);
      }
    } catch (err: any) {
      setError(err.message || 'Erro ao carregar ordens de serviço');
      setServiceOrders([]);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = useCallback(() => {
    setIsRefreshing(true);
    loadServiceOrders();
  }, [user]);

  const handleCardPress = (serviceOrder: ServiceOrder) => {
    setSelectedOrder(serviceOrder);
  };

  const getClientCpf = (serviceOrder: ServiceOrder) => {
    const client = serviceOrder.clientId as any;
    return typeof client === 'object' && client ? String(client.document || '') : '';
  };

  const getClientName = (serviceOrder: ServiceOrder) => {
    const client = serviceOrder.clientId as any;
    return typeof client === 'object' && client ? String(client.name || client.document || '') : '';
  };

  const filteredOrders = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return serviceOrders.filter((serviceOrder) => {
      const matchesStatus = selectedStatus === 'ALL' || serviceOrder.status === selectedStatus;
      const matchesQuery =
        query === '' ||
        serviceOrder._id.toLowerCase().includes(query) ||
        getClientName(serviceOrder).toLowerCase().includes(query) ||
        getClientCpf(serviceOrder).toLowerCase().includes(query);

      return matchesStatus && matchesQuery;
    });
  }, [serviceOrders, searchQuery, selectedStatus]);

  // Estado de carregamento inicial
  if (isLoading) {
    return <Loading message="Carregando ordens de serviço..." fullScreen />;
  }

  // Estado de erro
  if (error && !serviceOrders.length) {
    return (
      <View className="flex-1 bg-white">
        <View className="p-4 bg-red-50 border-b border-red-200">
          <Text className="text-red-600 text-center">{error}</Text>
        </View>
        <EmptyState
          icon="⚠️"
          title="Erro ao carregar"
          description="Não foi possível carregar suas ordens de serviço"
        />
      </View>
    );
  }

  return (
    <View className="flex-1 bg-gray-50">
      {/* Cabeçalho */}
      <View className="bg-white p-4 border-b border-gray-200">
        <Text className="text-2xl font-bold text-gray-900">
          {user?.role === 'ADMIN' ? 'Todas as Ordens de Serviço' : 'Minhas Ordens de Serviço'}
        </Text>
        <Text className="text-gray-600 mt-1">
          {filteredOrders.length} {filteredOrders.length === 1 ? 'ordem' : 'ordens'} de serviço
        </Text>
      </View>

      <View className="bg-white px-4 pb-4 border-b border-gray-200">
        <TextInput
          placeholder="Buscar por cliente, CPF ou nº da OS"
          placeholderTextColor="#9ca3af"
          value={searchQuery}
          onChangeText={setSearchQuery}
          className="border border-gray-300 rounded-lg px-4 py-3 text-gray-900 bg-white mb-3"
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {STATUS_OPTIONS.map((status) => {
            const active = selectedStatus === status;
            const label = status === 'ALL' ? 'Todas' : status;

            return (
              <TouchableOpacity
                key={status}
                onPress={() => setSelectedStatus(status)}
                className={`px-4 py-2 rounded-full border ${active ? 'bg-blue-600 border-blue-600' : 'bg-white border-gray-300'}`}
              >
                <Text className={active ? 'text-white font-medium' : 'text-gray-700 font-medium'}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Mensagem de erro (se houver, mas com dados) */}
      {error && (
        <View className="bg-orange-50 p-3 border-b border-orange-200">
          <Text className="text-orange-700 text-sm text-center">{error}</Text>
        </View>
      )}

      {/* Lista de ordens */}
      <FlatList
        data={filteredOrders}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <ServiceOrderCard
            serviceOrder={item}
            onPress={() => handleCardPress(item)}
          />
        )}
        contentContainerClassName="p-4"
        ListEmptyComponent={
          <EmptyState
            icon="📋"
            title="Nenhuma ordem de serviço"
            description="Nenhuma ordem encontrada para o filtro atual."
          />
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={['#2563eb']}
            tintColor="#2563eb"
          />
        }
      />
      <Modal
        visible={selectedOrder !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedOrder(null)}
      >
        <TopSafeArea modal>
        {selectedOrder && (
          <View className="flex-1 bg-white">
            <View className="flex-row items-center px-4 py-4 border-b border-gray-200">
              <TouchableOpacity onPress={() => setSelectedOrder(null)} className="mr-3">
                <Text className="text-blue-600 font-medium">← Voltar</Text>
              </TouchableOpacity>
              <View className="flex-1">
                <Text className="text-lg font-bold text-gray-900">
                  OS {selectedOrder.sequence ? String(selectedOrder.sequence).padStart(3, '0') : selectedOrder._id.slice(-8)}
                </Text>
                <Text className="text-sm text-gray-500">{selectedOrder.status}</Text>
              </View>
            </View>
            <ScrollView className="flex-1 p-4">
              <Text className="text-sm font-semibold text-gray-700 mb-2">Andamento</Text>
              {(['ORCAMENTO', 'APROVADO', 'EM_EXECUCAO', 'CONCLUIDO'] as const).map((status, index, statuses) => {
                const currentIndex = statuses.indexOf(selectedOrder.status);
                const reached = index <= currentIndex;
                return (
                  <View key={status} className="flex-row">
                    <View className="items-center w-6">
                      <View className={`w-3 h-3 rounded-full mt-1 ${reached ? 'bg-green-600' : 'bg-gray-300'}`} />
                      {index < statuses.length - 1 && (
                        <View className={`w-0.5 flex-1 ${index < currentIndex ? 'bg-green-600' : 'bg-gray-300'}`} />
                      )}
                    </View>
                    <Text className={`pb-5 text-sm ${reached ? 'text-gray-900 font-medium' : 'text-gray-400'}`}>
                      {status}
                    </Text>
                  </View>
                );
              })}

              <Text className="text-sm font-semibold text-gray-700 mb-2">Serviços</Text>
              {selectedOrder.services.map((service, index) => (
                <View key={`${service.description}-${index}`} className="bg-gray-50 border border-gray-200 rounded-lg p-3 mb-2">
                  <Text className="text-gray-900 font-medium">{service.description}</Text>
                  <Text className="text-gray-600 text-sm mt-1">
                    {service.estimatedHours}h estimadas · R$ {Number(service.price || 0).toFixed(2)}
                  </Text>
                  {service.scheduledDate && (
                    <Text className="text-gray-600 text-sm mt-1">
                      Agendado: {new Date(service.scheduledDate).toLocaleString('pt-BR')}
                    </Text>
                  )}
                </View>
              ))}

              <Text className="text-sm font-semibold text-gray-700 mt-3 mb-2">Custos</Text>
              <View className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                <Text className="text-gray-700">Mão de obra: R$ {Number(selectedOrder.laborCost || 0).toFixed(2)}</Text>
                <Text className="text-gray-700 mt-1">Peças: R$ {Number(selectedOrder.partsCost || 0).toFixed(2)}</Text>
                <Text className="text-gray-900 font-bold mt-2">Total: R$ {Number(selectedOrder.totalCost || 0).toFixed(2)}</Text>
              </View>
            </ScrollView>
          </View>
        )}
        </TopSafeArea>
      </Modal>
    </View>
  );
}
