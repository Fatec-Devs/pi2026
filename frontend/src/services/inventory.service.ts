import { api } from './api';
import { InventoryItem } from '../types/domain';

export interface InventoryPayload {
  name: string;
  sku: string;
  unit: string;
  quantity: number;
  minStock: number;
  unitCost: number;
  active?: boolean;
}

class InventoryService {
  async list(): Promise<InventoryItem[]> {
    return api.get<InventoryItem[]>('/inventory');
  }

  async create(data: InventoryPayload): Promise<InventoryItem> {
    return api.post<InventoryItem>('/inventory', data);
  }

  async update(id: string, data: Partial<InventoryPayload>): Promise<InventoryItem> {
    return api.put<InventoryItem>(`/inventory/${id}`, data);
  }

  async adjust(id: string, quantity: number): Promise<InventoryItem> {
    return api.patch<InventoryItem>(`/inventory/${id}/adjust`, { quantity });
  }

  async remove(id: string): Promise<void> {
    await api.delete(`/inventory/${id}`);
  }
}

export const inventoryService = new InventoryService();
