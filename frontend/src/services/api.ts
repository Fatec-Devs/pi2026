import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Platform } from 'react-native';

function getExpoHostUrl(): string | undefined {
  const hostUri = Constants.expoConfig?.hostUri?.trim();
  if (!hostUri) return undefined;

  const host = hostUri.split(':')[0];
  if (!host) return undefined;

  return `http://${host}:3333/api`;
}

function getApiBaseUrl(): string {
  const expoHostUrl = getExpoHostUrl();
  const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL?.trim();

  if (
    configuredApiUrl &&
    configuredApiUrl.startsWith('http') &&
    !configuredApiUrl.includes('{ip}') &&
    !configuredApiUrl.includes('{port}')
  ) {
    return configuredApiUrl;
  }

  if (expoHostUrl) {
    return expoHostUrl;
  }

  // Fallback manual somente para builds e ambientes sem hostUri do Expo.
  if (
    configuredApiUrl &&
    configuredApiUrl !== '/api' &&
    !configuredApiUrl.includes('{ip}') &&
    !configuredApiUrl.includes('{port}')
  ) {
    return configuredApiUrl;
  }

  return Platform.OS === 'android'
    ? 'http://10.0.2.2:3333/api'
    : 'http://localhost:3333/api';
}

const API_BASE_URL = getApiBaseUrl();
const TOKEN_KEY = '@pi2026:token';

// API Client class para gerenciar requisições
class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
  }

  // Define o token de autenticação
  async setToken(token: string | null) {
    this.token = token;
    if (token) {
      await AsyncStorage.setItem(TOKEN_KEY, token);
    } else {
      await AsyncStorage.removeItem(TOKEN_KEY);
    }
  }

  // Obtém o token atual
  async getToken(): Promise<string | null> {
    if (!this.token) {
      this.token = await AsyncStorage.getItem(TOKEN_KEY);
    }
    return this.token;
  }

  // Método genérico para fazer requisições
  async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const token = await this.getToken();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    };

    // Adiciona token se disponível
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config: RequestInit = {
      ...options,
      headers,
    };

    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}${endpoint}`, config);
    } catch (error: unknown) {
      console.error('Falha ao conectar à API:', error);
      throw {
        message: `Não foi possível conectar à API em ${this.baseUrl}. Verifique a rede e o endereço do backend.`,
        code: 'NETWORK_ERROR',
      } satisfies ApiError;
    }

    if (response.status === 204) {
      return undefined as T;
    }

    let data: unknown;
    try {
      data = await response.json();
    } catch (error: unknown) {
      console.error(`Resposta inválida da API (HTTP ${response.status}):`, error);
      throw {
        status: response.status,
        message: `A API retornou uma resposta inválida (HTTP ${response.status}).`,
        code: 'INVALID_RESPONSE',
      } satisfies ApiError;
    }

    if (!response.ok) {
      const errorData = data && typeof data === 'object' ? data : {};
      throw {
        status: response.status,
        message: 'message' in errorData && typeof errorData.message === 'string'
          ? errorData.message
          : `Erro na requisição (HTTP ${response.status}).`,
        code: 'code' in errorData && typeof errorData.code === 'string'
          ? errorData.code
          : 'UNKNOWN_ERROR',
      } satisfies ApiError;
    }

    return data as T;
  }

  // Métodos HTTP convenientes
  async get<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'GET' });
  }

  async post<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async put<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async patch<T>(endpoint: string, data?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: data ? JSON.stringify(data) : undefined,
    });
  }

  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }
}

// Instância única do cliente API
export const api = new ApiClient(API_BASE_URL);

// Tipo para erros da API
export interface ApiError {
  status?: number;
  message: string;
  code: string;
}
