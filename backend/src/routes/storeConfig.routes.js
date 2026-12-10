import { Router } from 'express';
import {
  getStoreConfig,
  resetStoreConfig,
  updateStoreConfig,
} from '../controllers/storeConfig.controller.js';
import { authorize, protect } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', getStoreConfig);
router.put('/', protect, authorize('ADMIN'), updateStoreConfig);
router.delete('/', protect, authorize('ADMIN'), resetStoreConfig);

export default router;
