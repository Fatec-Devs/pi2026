/**
 * Utilitário para debug da URL da API
 * Exibe qual URL está sendo usada e por quê
 */

import Constants from 'expo-constants';
import { Platform } from 'react-native';

export function debugApiUrl(): void {
  const hostUri = Constants.expoConfig?.hostUri?.trim();
  const expoHost = hostUri ? hostUri.split(':')[0] : undefined;
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

  console.log('\n' + '='.repeat(60));
  console.log('🔍 DEBUG: Configuração da API');
  console.log('='.repeat(60));
  console.log('Platform:', Platform.OS);
  console.log('Expo hostUri:', hostUri || '(não disponível)');
  console.log('Expo host extraído:', expoHost || '(não disponível)');
  console.log('EXPO_PUBLIC_API_URL (.env):', configuredUrl || '(não definida)');
  
  // Prioridade de descoberta
  if (expoHost) {
    console.log('\n✅ Usando URL descoberta via Expo:');
    console.log(`   http://${expoHost}:3333/api`);
  } else if (configuredUrl?.startsWith('http')) {
    console.log('\n✅ Usando URL configurada no .env:');
    console.log(`   ${configuredUrl}`);
  } else if (Platform.OS === 'android') {
    console.log('\n✅ Usando IP padrão Android Emulator:');
    console.log('   http://10.0.2.2:3333/api');
  } else {
    console.log('\n✅ Usando localhost padrão:');
    console.log('   http://localhost:3333/api');
  }
  console.log('='.repeat(60) + '\n');
}
