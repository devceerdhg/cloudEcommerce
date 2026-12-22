import fs from 'fs';
import os from 'os';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import {
  applySystemUpdateHandler,
  exportSiteBackupHandler,
  exportUploadsArchiveHandler,
  generateNewSiteBundleHandler,
  getSystemHealthHandler,
  getUpdateProgressHandler,
  getUpdateStatusHandler,
  githubPushWebhookHandler,
  importSiteBackupHandler,
  importUploadsArchiveHandler,
} from '../controllers/system.controller.js';
import { authorize, protect } from '../middlewares/auth.middleware.js';

const router = Router();

const tempDir = path.join(os.tmpdir(), 'cloudecommerce-migration');
if (!fs.existsSync(tempDir)) {
  fs.mkdirSync(tempDir, { recursive: true });
}

const migrationUpload = multer({
  dest: tempDir,
  limits: {
    fileSize: 500 * 1024 * 1024, // 500 MB max for DB/uploads archive migration
  },
});

// Public HMAC-signed GitHub push webhook (refreshes update notification cache)
router.post('/webhook/github', githubPushWebhookHandler);

// All remaining system/update/migration routes are strictly Super Admin (ADMIN) only
router.use(protect, authorize('ADMIN'));

router.get('/health-info', getSystemHealthHandler);
router.get('/update-status', getUpdateStatusHandler);
router.get('/update-progress', getUpdateProgressHandler);
router.post('/apply-update', applySystemUpdateHandler);

router.get('/migration/export', exportSiteBackupHandler);
router.get('/migration/uploads-archive', exportUploadsArchiveHandler);
router.post('/migration/import', migrationUpload.single('file'), importSiteBackupHandler);
router.post('/migration/import-uploads', migrationUpload.single('file'), importUploadsArchiveHandler);
router.post('/migration/generate-bundle', generateNewSiteBundleHandler);

export default router;
