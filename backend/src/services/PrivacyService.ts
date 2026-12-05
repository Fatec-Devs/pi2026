import { Types } from 'mongoose';
import { AppError } from '../config/AppError';
import { AuditLogModel } from '../database/models/AuditLog.model';
import { ConsentModel } from '../database/models/Consent.model';
import { PrivacyRequestModel, PrivacyRequestType } from '../database/models/PrivacyRequest.model';
import { UserModel } from '../database/models/User.model';
import { ClientRepository } from '../repositories/ClientRepository';
import { ServiceOrderRepository } from '../repositories/ServiceOrderRepository';

export const PRIVACY_POLICY_VERSION = '1.0';
export const SERVICE_PURPOSE = 'Gestão da conta e prestação dos serviços da oficina';

const clientRepository = new ClientRepository();
const serviceOrderRepository = new ServiceOrderRepository();

export async function grantServiceConsent(userId: string) {
  return grantConsent(userId, SERVICE_PURPOSE);
}

export async function listConsents(userId: string) {
  return ConsentModel.find({ userId }).sort({ grantedAt: -1 }).lean();
}

export async function grantConsent(userId: string, purpose: string) {
  if (purpose !== SERVICE_PURPOSE) {
    throw new AppError('Finalidade de consentimento inválida', 'VALIDATION_ERROR', 400);
  }
  return ConsentModel.create({
    userId: new Types.ObjectId(userId),
    purpose: SERVICE_PURPOSE,
    policyVersion: PRIVACY_POLICY_VERSION,
    grantedAt: new Date(),
  });
}

export async function revokeConsent(userId: string, consentId: string) {
  if (!Types.ObjectId.isValid(consentId)) {
    throw new AppError('Consentimento não encontrado', 'CONSENT_NOT_FOUND', 404);
  }
  const consent = await ConsentModel.findOneAndUpdate(
    { _id: consentId, userId, revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } },
    { new: true },
  );
  if (!consent) {
    throw new AppError('Consentimento não encontrado ou já revogado', 'CONSENT_NOT_FOUND', 404);
  }
  return consent;
}

export async function exportUserData(userId: string) {
  const user = await UserModel.findById(userId);
  if (!user) throw new AppError('Usuário não encontrado', 'USER_NOT_FOUND', 404);

  const client = await clientRepository.findByUserId(userId);
  const serviceOrders = client
    ? await serviceOrderRepository.findByClientId(client._id.toString())
    : [];
  const consents = await listConsents(userId);

  return {
    user: {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      active: user.active,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    },
    client: client?.toJSON() ?? null,
    serviceOrders: serviceOrders.map((order) => order.toJSON()),
    consents,
  };
}

export async function createPrivacyRequest(
  userId: string,
  type: PrivacyRequestType,
  details?: string,
) {
  return PrivacyRequestModel.create({ userId, type, details });
}

export async function listOwnPrivacyRequests(userId: string) {
  const requests = await PrivacyRequestModel.find({ userId }).sort({ createdAt: -1 });
  return requests.map((request) => request.toJSON());
}

export async function listPrivacyRequests() {
  const requests = await PrivacyRequestModel.find().sort({ createdAt: -1 }).limit(200);
  return requests.map((request) => request.toJSON());
}

export async function reviewPrivacyRequest(
  requestId: string,
  reviewedBy: string,
  status: 'COMPLETED' | 'REJECTED',
  resolutionNote?: string,
) {
  if (!Types.ObjectId.isValid(requestId)) {
    throw new AppError('Solicitação não encontrada', 'PRIVACY_REQUEST_NOT_FOUND', 404);
  }

  const request = await PrivacyRequestModel.findOneAndUpdate(
    { _id: requestId, status: 'PENDING' },
    {
      $set: {
        status,
        resolutionNote,
        reviewedBy: new Types.ObjectId(reviewedBy),
        reviewedAt: new Date(),
      },
    },
    { new: true, runValidators: true },
  );
  if (!request) {
    throw new AppError('Solicitação não encontrada ou já analisada', 'PRIVACY_REQUEST_NOT_FOUND', 404);
  }
  return request;
}

export async function listAuditLogs(limit = 100) {
  const safeLimit = Math.min(Math.max(limit, 1), 200);
  return AuditLogModel.find().sort({ createdAt: -1 }).limit(safeLimit).lean();
}
