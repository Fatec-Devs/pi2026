import { Request, Response } from 'express';
import { readFileSync } from 'fs';
import { resolve } from 'path';
import { AppError } from '../config/AppError';
import { auditRequest } from '../services/AuditLogService';
import {
  createPrivacyRequest,
  exportUserData,
  grantConsent,
  listAuditLogs as getAuditLogs,
  listConsents,
  listOwnPrivacyRequests,
  listPrivacyRequests,
  reviewPrivacyRequest,
  revokeConsent,
  PRIVACY_POLICY_VERSION,
  SERVICE_PURPOSE,
} from '../services/PrivacyService';

const privacyPolicy = readFileSync(resolve(__dirname, '../../../docs/privacy-policy.md'), 'utf8');

export class PrivacyController {
  getPolicy = async (_req: Request, res: Response) => {
    return res.status(200).json({
      version: PRIVACY_POLICY_VERSION,
      purpose: SERVICE_PURPOSE,
      policy: privacyPolicy,
      consentRequiredForRegistration: true,
    });
  };

  exportData = async (req: Request, res: Response) => {
    const data = await exportUserData(req.user!.userId);
    await auditRequest(req, 'privacy.data.export', 'User', req.user!.userId);
    return res.status(200).json(data);
  };

  listConsents = async (req: Request, res: Response) => {
    return res.status(200).json({ consents: await listConsents(req.user!.userId) });
  };

  grantConsent = async (req: Request, res: Response) => {
    const consent = await grantConsent(req.user!.userId, req.body?.purpose);
    await auditRequest(req, 'privacy.consent.grant', 'Consent', consent._id.toString());
    return res.status(201).json({ consent });
  };

  revokeConsent = async (req: Request, res: Response) => {
    const consent = await revokeConsent(req.user!.userId, req.params.consentId);
    await auditRequest(req, 'privacy.consent.revoke', 'Consent', consent._id.toString());
    return res.status(200).json({ consent });
  };

  createRequest = async (req: Request, res: Response) => {
    const { type, details } = req.body as { type?: string; details?: string };
    if (!['ACCESS', 'CORRECTION', 'DELETION'].includes(type ?? '')) {
      throw new AppError('Tipo de solicitação inválido', 'VALIDATION_ERROR', 400);
    }
    if (details !== undefined && typeof details !== 'string') {
      throw new AppError('Detalhes devem ser um texto', 'VALIDATION_ERROR', 400);
    }
    if (details && details.length > 1000) {
      throw new AppError('Detalhes não podem exceder 1000 caracteres', 'VALIDATION_ERROR', 400);
    }
    const request = await createPrivacyRequest(
      req.user!.userId,
      type as 'ACCESS' | 'CORRECTION' | 'DELETION',
      details?.trim(),
    );
    await auditRequest(req, 'privacy.request.create', 'PrivacyRequest', request._id.toString());
    return res.status(201).json({ request });
  };

  listOwnRequests = async (req: Request, res: Response) => {
    return res.status(200).json({ requests: await listOwnPrivacyRequests(req.user!.userId) });
  };

  listRequests = async (_req: Request, res: Response) => {
    return res.status(200).json({ requests: await listPrivacyRequests() });
  };

  reviewRequest = async (req: Request, res: Response) => {
    const { status, resolutionNote } = req.body as {
      status?: string;
      resolutionNote?: string;
    };
    if (status !== 'COMPLETED' && status !== 'REJECTED') {
      throw new AppError('Status de análise inválido', 'VALIDATION_ERROR', 400);
    }
    if (resolutionNote !== undefined && typeof resolutionNote !== 'string') {
      throw new AppError('A justificativa deve ser um texto', 'VALIDATION_ERROR', 400);
    }
    if (resolutionNote && resolutionNote.length > 1000) {
      throw new AppError('A justificativa não pode exceder 1000 caracteres', 'VALIDATION_ERROR', 400);
    }
    const request = await reviewPrivacyRequest(
      req.params.requestId,
      req.user!.userId,
      status,
      resolutionNote?.trim(),
    );
    await auditRequest(req, 'privacy.request.review', 'PrivacyRequest', request._id.toString());
    return res.status(200).json({ request });
  };

  listAuditLogs = async (req: Request, res: Response) => {
    const parsedLimit = Number(req.query.limit);
    const limit = Number.isFinite(parsedLimit) ? parsedLimit : 100;
    return res.status(200).json({ logs: await getAuditLogs(limit) });
  };
}
