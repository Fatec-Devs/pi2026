import { ServiceOrderRepository } from '../repositories/ServiceOrderRepository';
import { ClientRepository } from '../repositories/ClientRepository';
import { MachineRepository } from '../repositories/MachineRepository';
import { AppError } from '../config/AppError';
import { IServiceOrder } from '../database/models/ServiceOrder.model';
import { FinancialEntryModel } from '../database/models/financialEntry.model';
import { InventoryItemModel } from '../database/models/inventoryItem.model';

export class ServiceOrderService {
  private serviceOrderRepository: ServiceOrderRepository;
  private clientRepository: ClientRepository;
  private machineRepository: MachineRepository;

  constructor() {
    this.serviceOrderRepository = new ServiceOrderRepository();
    this.clientRepository = new ClientRepository();
    this.machineRepository = new MachineRepository();
  }

  /**
   * Cria uma nova ordem de serviço
   */
  async create(
    data: Partial<IServiceOrder>,
    userRole: string,
    userId: string
  ) {
    // Valida que cliente existe
    const client = await this.clientRepository.findById(
      data.clientId!.toString()
    );

    if (!client) {
      throw new AppError('Cliente não encontrado', 'CLIENT_NOT_FOUND', 404);
    }

    // Se usuário é CLIENT, valida que está criando para si mesmo
    if (userRole === 'CLIENT') {
      const userClient = await this.clientRepository.findByUserId(userId);

      if (!userClient || userClient._id.toString() !== data.clientId!.toString()) {
        throw new AppError(
          'Você só pode criar ordens de serviço para si mesmo',
          'FORBIDDEN',
          403
        );
      }

      // Cliente só pode criar com status ORCAMENTO
      data.status = 'ORCAMENTO';
    }

    // Valida que máquina existe e está ativa
    const machine = await this.machineRepository.findById(
      data.machineId!.toString()
    );

    if (!machine) {
      throw new AppError('Máquina não encontrada', 'MACHINE_NOT_FOUND', 404);
    }

    if (!machine.active) {
      throw new AppError('Máquina inativa', 'MACHINE_INACTIVE', 400);
    }

    // Valida que há pelo menos um serviço
    if (!data.services || data.services.length === 0) {
      throw new AppError(
        'Deve haver pelo menos um serviço',
        'NO_SERVICES',
        400
      );
    }

    // Valida dados dos serviços
    data.services.forEach((service, index) => {
      if (!service.description || service.description.trim() === '') {
        throw new AppError(
          `Serviço ${index + 1}: Descrição é obrigatória`,
          'INVALID_SERVICE',
          400
        );
      }

      if (service.estimatedHours < 0) {
        throw new AppError(
          `Serviço ${index + 1}: Horas estimadas não podem ser negativas`,
          'INVALID_SERVICE',
          400
        );
      }

      if (service.price < 0) {
        throw new AppError(
          `Serviço ${index + 1}: Preço não pode ser negativo`,
          'INVALID_SERVICE',
          400
        );
      }
    });

    const servicesTotal = data.services.reduce((total, service) => {
      return total + (service.price || 0);
    }, 0);

    // Define valores padrão
    if (!data.status) {
      data.status = 'ORCAMENTO';
    }

    if (data.laborCost === undefined) {
      data.laborCost = servicesTotal;
    }

    if (data.partsCost === undefined) {
      data.partsCost = 0;
    }

    if (data.totalCost === undefined) {
      data.totalCost = data.laborCost + data.partsCost;
    }

    const createdServiceOrder = await this.serviceOrderRepository.create(data);

    await this.syncFinanceEntry(createdServiceOrder);

    return createdServiceOrder;
  }

  /**
   * Lista todas as ordens de serviço
   */
  async list(userRole: string, userId?: string) {
    // Admin vê todas
    if (userRole === 'ADMIN') {
      return await this.serviceOrderRepository.findAll();
    }

    // Cliente vê apenas suas ordens
    if (userId) {
      const client = await this.clientRepository.findByUserId(userId);

      if (!client) {
        return [];
      }

      return await this.serviceOrderRepository.findByClientId(
        client._id.toString()
      );
    }

    return [];
  }

  /**
   * Busca ordem de serviço por ID
   */
  async getById(id: string, userRole: string, userId?: string) {
    const serviceOrder = await this.serviceOrderRepository.findById(id);

    if (!serviceOrder) {
      throw new AppError(
        'Ordem de serviço não encontrada',
        'SERVICE_ORDER_NOT_FOUND',
        404
      );
    }

    // Se cliente, valida que ordem pertence a ele
    if (userRole === 'CLIENT' && userId) {
      const client = await this.clientRepository.findByUserId(userId);

      if (
        !client ||
        serviceOrder.clientId.toString() !== client._id.toString()
      ) {
        throw new AppError(
          'Sem permissão para acessar esta ordem de serviço',
          'FORBIDDEN',
          403
        );
      }
    }

    return serviceOrder;
  }

  /**
   * Lista histórico de ordens de serviço de um cliente
   */
  async getClientHistory(clientId: string, userRole: string, userId?: string) {
    // Se cliente, valida que está acessando seu próprio histórico
    if (userRole === 'CLIENT' && userId) {
      const client = await this.clientRepository.findByUserId(userId);

      if (!client || client._id.toString() !== clientId) {
        throw new AppError(
          'Sem permissão para acessar histórico deste cliente',
          'FORBIDDEN',
          403
        );
      }
    }

    return await this.serviceOrderRepository.findByClientId(clientId);
  }

  /**
   * Atualiza status de uma ordem de serviço
   */
  async updateStatus(
    id: string,
    status: 'ORCAMENTO' | 'APROVADO' | 'EM_EXECUCAO' | 'CONCLUIDO',
    userRole: string
  ) {
    // Apenas admin pode atualizar status
    if (userRole !== 'ADMIN') {
      throw new AppError(
        'Sem permissão para atualizar status',
        'FORBIDDEN',
        403
      );
    }

    const serviceOrder = await this.serviceOrderRepository.findById(id);

    if (!serviceOrder) {
      throw new AppError(
        'Ordem de serviço não encontrada',
        'SERVICE_ORDER_NOT_FOUND',
        404
      );
    }

    // Valida transição de status
    const validTransitions: Record<string, string[]> = {
      ORCAMENTO: ['APROVADO'],
      APROVADO: ['EM_EXECUCAO'],
      EM_EXECUCAO: ['CONCLUIDO'],
      CONCLUIDO: [],
    };

    if (!validTransitions[serviceOrder.status].includes(status)) {
      throw new AppError(
        `Transição de status inválida: ${serviceOrder.status} → ${status}`,
        'INVALID_STATUS_TRANSITION',
        400
      );
    }

    // Se mudando para CONCLUIDO, valida custos
    if (status === 'CONCLUIDO') {
      if (
        serviceOrder.laborCost < 0 ||
        serviceOrder.partsCost < 0 ||
        serviceOrder.totalCost < 0
      ) {
        throw new AppError(
          'Custos não podem ser negativos',
          'INVALID_COSTS',
          400
        );
      }
    }

    const updatedServiceOrder = await this.serviceOrderRepository.updateStatus(id, status);

    if (updatedServiceOrder && status === 'APROVADO') {
      await this.syncFinanceEntry(updatedServiceOrder);
    }

    return updatedServiceOrder;
  }

  /**
   * Adiciona materiais a uma ordem de serviço
   */
  async addMaterials(
    id: string,
    materials: Array<{
      inventoryItemId: string;
      quantity: number;
      unitCost: number;
    }>,
    userRole: string
  ) {
    // Apenas admin pode adicionar materiais
    if (userRole !== 'ADMIN') {
      throw new AppError(
        'Sem permissão para adicionar materiais',
        'FORBIDDEN',
        403
      );
    }

    const serviceOrder = await this.serviceOrderRepository.findById(id);

    if (!serviceOrder) {
      throw new AppError(
        'Ordem de serviço não encontrada',
        'SERVICE_ORDER_NOT_FOUND',
        404
      );
    }

    // Valida dados dos materiais
    materials.forEach((material, index) => {
      if (material.quantity <= 0) {
        throw new AppError(
          `Material ${index + 1}: Quantidade deve ser maior que zero`,
          'INVALID_MATERIAL',
          400
        );
      }

      if (material.unitCost < 0) {
        throw new AppError(
          `Material ${index + 1}: Custo não pode ser negativo`,
          'INVALID_MATERIAL',
          400
        );
      }
    });

    const deducted: Array<{ inventoryItemId: string; quantity: number }> = [];

    try {
      for (const material of materials) {
        const inventoryItem = await InventoryItemModel.findById(material.inventoryItemId);
        if (!inventoryItem) {
          throw new AppError('Item de estoque não encontrado', 'INVENTORY_NOT_FOUND', 404);
        }
        if (!inventoryItem.active) {
          throw new AppError('Item de estoque inativo', 'INVENTORY_INACTIVE', 400);
        }
        if (inventoryItem.quantity < material.quantity) {
          throw new AppError(
            `Estoque insuficiente para ${inventoryItem.name}`,
            'INSUFFICIENT_STOCK',
            400
          );
        }
      }

      for (const material of materials) {
        const inventoryItem = await InventoryItemModel.findById(material.inventoryItemId);
        if (!inventoryItem) {
          throw new AppError('Item de estoque não encontrado', 'INVENTORY_NOT_FOUND', 404);
        }

        inventoryItem.quantity -= material.quantity;
        await inventoryItem.save();
        deducted.push({
          inventoryItemId: inventoryItem._id.toString(),
          quantity: material.quantity,
        });
      }

      const normalizedMaterials = [];
      for (const material of materials) {
        const inventoryItem = await InventoryItemModel.findById(material.inventoryItemId);
        if (!inventoryItem) {
          throw new AppError('Item de estoque não encontrado', 'INVENTORY_NOT_FOUND', 404);
        }
        normalizedMaterials.push({
          inventoryItemId: material.inventoryItemId,
          quantity: material.quantity,
          unitCost: inventoryItem.unitCost,
        });
      }

      const partsCost = [...serviceOrder.materials, ...normalizedMaterials].reduce(
        (total, material) => total + material.quantity * material.unitCost,
        0
      );
      const updatedServiceOrder = await this.serviceOrderRepository.addMaterials(
        id,
        normalizedMaterials,
        'APPLIED',
        partsCost,
        (serviceOrder.laborCost || 0) + partsCost
      );

      if (updatedServiceOrder) {
        await this.syncFinanceEntry(updatedServiceOrder);
      }
      return updatedServiceOrder;
    } catch (error) {
      for (const deduction of deducted) {
        await InventoryItemModel.findByIdAndUpdate(deduction.inventoryItemId, {
          $inc: { quantity: deduction.quantity },
        });
      }
      await this.serviceOrderRepository.update(id, { stockAdjustmentStatus: 'FAILED' });
      throw error;
    }
  }

  /**
   * Atualiza custos de uma ordem de serviço
   */
  async updateCosts(
    id: string,
    laborCost: number,
    partsCost: number,
    totalCost: number,
    userRole: string
  ) {
    // Apenas admin pode atualizar custos
    if (userRole !== 'ADMIN') {
      throw new AppError(
        'Sem permissão para atualizar custos',
        'FORBIDDEN',
        403
      );
    }

    const serviceOrder = await this.serviceOrderRepository.findById(id);

    if (!serviceOrder) {
      throw new AppError(
        'Ordem de serviço não encontrada',
        'SERVICE_ORDER_NOT_FOUND',
        404
      );
    }

    // Valida custos
    if (laborCost < 0 || partsCost < 0 || totalCost < 0) {
      throw new AppError(
        'Custos não podem ser negativos',
        'INVALID_COSTS',
        400
      );
    }

    const updatedServiceOrder = await this.serviceOrderRepository.updateCosts(
      id,
      laborCost,
      partsCost,
      totalCost
    );

    if (updatedServiceOrder && updatedServiceOrder.status !== 'ORCAMENTO') {
      await this.syncFinanceEntry(updatedServiceOrder);
    }

    return updatedServiceOrder;
  }

  async updateServiceTime(
    id: string,
    serviceIndex: number,
    timeSpentHours: number,
    timeSpentDate?: string,
    timeNotes?: string,
    userRole?: string
  ) {
    if (userRole !== 'ADMIN') {
      throw new AppError(
        'Sem permissão para registrar tempo gasto',
        'FORBIDDEN',
        403
      );
    }

    const serviceOrder = await this.serviceOrderRepository.findById(id);

    if (!serviceOrder) {
      throw new AppError(
        'Ordem de serviço não encontrada',
        'SERVICE_ORDER_NOT_FOUND',
        404
      );
    }

    if (!serviceOrder.services || serviceIndex >= serviceOrder.services.length) {
      throw new AppError(
        'Serviço não encontrado nesta ordem de serviço',
        'INVALID_SERVICE',
        400
      );
    }

    if (Number.isNaN(timeSpentHours) || timeSpentHours < 0) {
      throw new AppError(
        'Tempo gasto deve ser um número maior ou igual a zero',
        'INVALID_TIME_SPENT',
        400
      );
    }

    const normalizedDate = timeSpentDate ? new Date(timeSpentDate) : new Date();
    if (Number.isNaN(normalizedDate.getTime())) {
      throw new AppError(
        'Data de tempo gasto inválida',
        'INVALID_TIME_DATE',
        400
      );
    }

    const service = serviceOrder.services[serviceIndex];
    service.timeSpentHours = Number(timeSpentHours);
    service.timeSpentDate = normalizedDate;
    service.timeNotes = timeNotes?.trim() || '';

    return await this.serviceOrderRepository.update(id, {
      services: serviceOrder.services,
    });
  }

  async updateServiceSchedule(
    id: string,
    serviceIndex: number,
    possibleDates: unknown,
    scheduledDate: unknown,
    userRole?: string
  ) {
    if (userRole !== 'ADMIN') {
      throw new AppError('Sem permissão para agendar serviços', 'FORBIDDEN', 403);
    }

    if (!Array.isArray(possibleDates)) {
      throw new AppError('Lista de datas possível é obrigatória', 'INVALID_POSSIBLE_DATES', 400);
    }

    const normalizedPossibleDates = possibleDates.map((value) => {
      const date = new Date(String(value));
      if (Number.isNaN(date.getTime())) {
        throw new AppError('Uma das datas possíveis é inválida', 'INVALID_POSSIBLE_DATE', 400);
      }
      return date;
    });

    let normalizedScheduledDate: Date | null = null;
    if (scheduledDate !== undefined && scheduledDate !== null && String(scheduledDate).trim() !== '') {
      normalizedScheduledDate = new Date(String(scheduledDate));
      if (Number.isNaN(normalizedScheduledDate.getTime())) {
        throw new AppError('Data agendada inválida', 'INVALID_SCHEDULED_DATE', 400);
      }

      const scheduledKey = normalizedScheduledDate.toISOString().slice(0, 10);
      const isPossible = normalizedPossibleDates.some((date) => date.toISOString().slice(0, 10) === scheduledKey);
      if (!isPossible) {
        throw new AppError('A data agendada deve estar na lista de datas possíveis', 'INVALID_SCHEDULED_DATE', 400);
      }
    }

    const serviceOrder = await this.serviceOrderRepository.findById(id);
    if (!serviceOrder) {
      throw new AppError('Ordem de serviço não encontrada', 'SERVICE_ORDER_NOT_FOUND', 404);
    }

    if (!serviceOrder.services || serviceIndex >= serviceOrder.services.length) {
      throw new AppError('Serviço não encontrado nesta ordem de serviço', 'INVALID_SERVICE', 400);
    }

    const service = serviceOrder.services[serviceIndex];
    service.possibleDates = normalizedPossibleDates;
    service.scheduledDate = normalizedScheduledDate;

    return await this.serviceOrderRepository.update(id, { services: serviceOrder.services });
  }

  private async syncFinanceEntry(serviceOrder: IServiceOrder) {
    const amount = Math.max(serviceOrder.totalCost || 0, 0);
    const orderNumber = serviceOrder.sequence
      ? String(serviceOrder.sequence).padStart(3, '0')
      : serviceOrder._id.toString().slice(-6);

    await FinancialEntryModel.findOneAndUpdate(
      {
        serviceOrderId: serviceOrder._id,
        type: 'INCOME',
      },
      {
        serviceOrderId: serviceOrder._id,
        type: 'INCOME',
        description: `OS ${orderNumber}`,
        amount,
        date: serviceOrder.updatedAt || new Date(),
        category: 'ORDEM_SERVICO',
      },
      { upsert: true, new: true, runValidators: true }
    );
  }
}
