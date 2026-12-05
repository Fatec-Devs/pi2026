import { Request, Response } from 'express';
import { ServiceOrderService } from '../services/ServiceOrderService';
import { auditRequest } from '../services/AuditLogService';

export class ServiceOrderController {
  private serviceOrderService: ServiceOrderService;

  constructor() {
    this.serviceOrderService = new ServiceOrderService();
  }

  /**
   * GET /service-orders
   */
  list = async (req: Request, res: Response) => {
    const userRole = req.user?.role;
    const userId = req.user?.userId;

    const serviceOrders = await this.serviceOrderService.list(
      userRole!,
      userId
    );

    await auditRequest(req, 'service-order.read.list', 'ServiceOrder');
    return res.status(200).json({
      serviceOrders,
      total: serviceOrders.length,
    });
  };

  /**
   * GET /service-orders/:id
   */
  getById = async (req: Request, res: Response) => {
    const { id } = req.params;
    const userRole = req.user?.role;
    const userId = req.user?.userId;

    const serviceOrder = await this.serviceOrderService.getById(
      id,
      userRole!,
      userId
    );

    await auditRequest(req, 'service-order.read', 'ServiceOrder', id);
    return res.status(200).json(serviceOrder);
  };

  /**
   * GET /service-orders/client/:clientId/history
   */
  getClientHistory = async (req: Request, res: Response) => {
    const { clientId } = req.params;
    const userRole = req.user?.role;
    const userId = req.user?.userId;

    const serviceOrders = await this.serviceOrderService.getClientHistory(
      clientId,
      userRole!,
      userId
    );

    await auditRequest(req, 'service-order.read.history', 'ServiceOrder', clientId);
    return res.status(200).json({
      serviceOrders,
      total: serviceOrders.length,
    });
  };

  /**
   * POST /service-orders
   */
  create = async (req: Request, res: Response) => {
    const userRole = req.user?.role;
    const userId = req.user?.userId;
    const { clientId, machineId, services, notes } = req.body;

    // Validação básica
    if (!clientId || !machineId || !services || services.length === 0) {
      return res.status(400).json({
        code: 'MISSING_FIELDS',
        message: 'Cliente, máquina e serviços são obrigatórios',
      });
    }

    const serviceOrder = await this.serviceOrderService.create(
      {
        clientId,
        machineId,
        services,
        notes,
      },
      userRole!,
      userId!
    );

    await auditRequest(req, 'service-order.create', 'ServiceOrder', serviceOrder._id.toString());
    return res.status(201).json({
      serviceOrder,
      message: 'Ordem de serviço criada com sucesso',
    });
  };

  /**
   * PATCH /service-orders/:id/status
   */
  updateStatus = async (req: Request, res: Response) => {
    const { id } = req.params;
    const { status } = req.body;
    const userRole = req.user?.role;

    // Validação básica
    if (!status) {
      return res.status(400).json({
        code: 'MISSING_FIELDS',
        message: 'Status é obrigatório',
      });
    }

    const validStatuses = ['ORCAMENTO', 'APROVADO', 'EM_EXECUCAO', 'CONCLUIDO'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        code: 'INVALID_STATUS',
        message: 'Status inválido',
      });
    }

    const serviceOrder = await this.serviceOrderService.updateStatus(
      id,
      status,
      userRole!
    );

    await auditRequest(req, 'service-order.status.update', 'ServiceOrder', id);
    return res.status(200).json(serviceOrder);
  };

  /**
   * PATCH /service-orders/:id/materials
   */
  addMaterials = async (req: Request, res: Response) => {
    const { id } = req.params;
    const { materials } = req.body;
    const userRole = req.user?.role;

    // Validação básica
    if (!materials || !Array.isArray(materials)) {
      return res.status(400).json({
        code: 'INVALID_MATERIALS',
        message: 'Materiais devem ser um array',
      });
    }

    const serviceOrder = await this.serviceOrderService.addMaterials(
      id,
      materials,
      userRole!
    );

    await auditRequest(req, 'service-order.materials.update', 'ServiceOrder', id);
    return res.status(200).json(serviceOrder);
  };

  /**
   * PATCH /service-orders/:id/costs
   */
  updateCosts = async (req: Request, res: Response) => {
    const { id } = req.params;
    const { laborCost, partsCost, totalCost } = req.body;
    const userRole = req.user?.role;

    // Validação básica
    if (
      laborCost === undefined ||
      partsCost === undefined ||
      totalCost === undefined
    ) {
      return res.status(400).json({
        code: 'MISSING_FIELDS',
        message: 'Todos os custos são obrigatórios',
      });
    }

    const serviceOrder = await this.serviceOrderService.updateCosts(
      id,
      laborCost,
      partsCost,
      totalCost,
      userRole!
    );

    await auditRequest(req, 'service-order.costs.update', 'ServiceOrder', id);
    return res.status(200).json(serviceOrder);
  };

  /**
   * PATCH /service-orders/:id/services/:serviceIndex/time
   */
  updateServiceTime = async (req: Request, res: Response) => {
    const { id, serviceIndex } = req.params;
    const { timeSpentHours, timeSpentDate, timeNotes } = req.body;
    const userRole = req.user?.role;

    if (timeSpentHours === undefined) {
      return res.status(400).json({
        code: 'MISSING_FIELDS',
        message: 'tempo gasto é obrigatório',
      });
    }

    const parsedIndex = Number(serviceIndex);
    if (!Number.isInteger(parsedIndex) || parsedIndex < 0) {
      return res.status(400).json({
        code: 'INVALID_SERVICE_INDEX',
        message: 'Índice do serviço inválido',
      });
    }

    const serviceOrder = await this.serviceOrderService.updateServiceTime(
      id,
      parsedIndex,
      Number(timeSpentHours),
      timeSpentDate,
      timeNotes,
      userRole!
    );

    await auditRequest(req, 'service-order.time.update', 'ServiceOrder', id);
    return res.status(200).json(serviceOrder);
  };

  /**
   * PATCH /service-orders/:id/services/:serviceIndex/schedule
   */
  updateServiceSchedule = async (req: Request, res: Response) => {
    const { id, serviceIndex } = req.params;
    const { possibleDates, scheduledDate } = req.body;

    const parsedIndex = Number(serviceIndex);
    if (!Number.isInteger(parsedIndex) || parsedIndex < 0) {
      return res.status(400).json({
        code: 'INVALID_SERVICE_INDEX',
        message: 'Índice do serviço inválido',
      });
    }

    const serviceOrder = await this.serviceOrderService.updateServiceSchedule(
      id,
      parsedIndex,
      possibleDates,
      scheduledDate,
      req.user?.role
    );

    await auditRequest(req, 'service-order.schedule.update', 'ServiceOrder', id);
    return res.status(200).json(serviceOrder);
  };
}
