import { Request } from 'express';
import { Types } from 'mongoose';
import { AuditLogModel } from '../database/models/AuditLog.model';

export async function writeAuditLog(input: {
  actorUserId?: string;
  actorRole?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  ipAddress?: string;
}) {
  return AuditLogModel.create({
    ...input,
    actorUserId: input.actorUserId ? new Types.ObjectId(input.actorUserId) : undefined,
  });
}

export async function auditRequest(
  req: Request,
  action: string,
  resourceType: string,
  resourceId?: string,
) {
  return writeAuditLog({
    actorUserId: req.user?.userId,
    actorRole: req.user?.role,
    action,
    resourceType,
    resourceId,
    ipAddress: req.ip,
  });
}
