import { Request, RequestHandler, Response, Router } from 'express';
import { PrivacyController } from '../../controllers/PrivacyController';
import { authMiddleware, requireRole } from '../../middlewares/auth.middleware';

const router = Router();
const controller = new PrivacyController();

function handle(
  action: (req: Request, res: Response) => Promise<unknown>,
): RequestHandler {
  return (req, res, next) => {
    void action(req, res).catch(next);
  };
}

router.get('/policy', handle(controller.getPolicy));
router.use(authMiddleware);
router.get('/data-export', handle(controller.exportData));
router.get('/consents', handle(controller.listConsents));
router.post('/consents', handle(controller.grantConsent));
router.patch('/consents/:consentId/revoke', handle(controller.revokeConsent));
router.post('/requests', handle(controller.createRequest));
router.get('/requests/me', handle(controller.listOwnRequests));
router.get('/requests', requireRole('ADMIN'), handle(controller.listRequests));
router.patch('/requests/:requestId', requireRole('ADMIN'), handle(controller.reviewRequest));
router.get('/audit-logs', requireRole('ADMIN'), handle(controller.listAuditLogs));

export default router;
