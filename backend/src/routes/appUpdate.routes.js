import { Router } from 'express';
import {
  getUpdateProgressHandler,
  getUpdateStatusHandler,
  startAppUpdateHandler,
} from '../controllers/appUpdate.controller.js';
import { authorize, protect } from '../middlewares/auth.middleware.js';

const router = Router();

// Strictly Super Admin only — zero public exposure
router.use(protect, authorize('ADMIN'));

router.get('/status', getUpdateStatusHandler);
router.get('/progress', getUpdateProgressHandler);
router.post('/apply', startAppUpdateHandler);

export default router;
