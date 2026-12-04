import { Stack } from 'expo-router';
import { TopSafeArea } from '../../src/components/common/TopSafeArea';

export default function AdminLayout() {
  return (
    <TopSafeArea>
    <Stack>
      <Stack.Screen
        name="index"
        options={{
          title: 'Admin',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="clients"
        options={{
          title: 'Clientes',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="machines"
        options={{
          title: 'Máquinas',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="service-orders"
        options={{
          title: 'Ordens de Serviço',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="finance"
        options={{
          title: 'Financeiro',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="time-management"
        options={{
          title: 'Gestão de tempo',
          headerShown: false,
        }}
      />
      <Stack.Screen
        name="inventory"
        options={{
          title: 'Estoque',
          headerShown: false,
        }}
      />
    </Stack>
    </TopSafeArea>
  );
}
