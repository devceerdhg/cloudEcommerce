import fs from 'fs';
import {
  checkForUpdates,
  getSystemHealthInfo,
  getUpdateProgressState,
  invalidateUpdateCache,
  triggerSystemUpdate,
  verifyGithubWebhookSignature,
} from '../services/systemUpdate.service.js';
import {
  exportSiteBackupBuffer,
  generateNewSiteBundle,
  importSiteBackupFile,
  importUploadsArchive,
  streamUploadsArchive,
} from '../services/systemMigration.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getSystemHealthHandler = asyncHandler(async (_req, res) => {
  const data = await getSystemHealthInfo();
  return res.status(200).json(new ApiResponse(200, data, 'System health loaded'));
});

export const getUpdateStatusHandler = asyncHandler(async (req, res) => {
  const force = req.query.force === '1' || req.query.force === 'true';
  const data = await checkForUpdates({ force });
  return res.status(200).json(new ApiResponse(200, data, 'Update status checked'));
});

export const getUpdateProgressHandler = asyncHandler(async (_req, res) => {
  const data = getUpdateProgressState();
  return res.status(200).json(new ApiResponse(200, data, 'Update progress loaded'));
});

export const applySystemUpdateHandler = asyncHandler(async (req, res) => {
  const { mode = 'update', targetCommit = '', forceBuild = false } = req.body || {};
  const data = await triggerSystemUpdate({ mode, targetCommit, forceBuild });
  return res.status(202).json(new ApiResponse(202, data, 'System update started'));
});

export const githubPushWebhookHandler = asyncHandler(async (req, res) => {
  const sig = req.headers['x-hub-signature-256'] || '';
  const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
  if (!verifyGithubWebhookSignature(rawBody, sig)) {
    throw new ApiError(401, 'Invalid webhook signature.');
  }
  invalidateUpdateCache();
  // Fire immediate check in background so the next admin poll sees the update instantly
  checkForUpdates({ force: true }).catch(() => {});
  return res.status(200).json(new ApiResponse(200, { notified: true }, 'Update cache refreshed'));
});

export const exportSiteBackupHandler = asyncHandler(async (req, res) => {
  const includeOrders = req.query.includeOrders !== 'false';
  const includeCustomers = req.query.includeCustomers !== 'false';
  const includeLogs = req.query.includeLogs === 'true';

  const { buffer, filename } = await exportSiteBackupBuffer({
    includeOrders,
    includeCustomers,
    includeLogs,
  });

  res.setHeader('Content-Type', 'application/gzip');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.setHeader('Content-Length', String(buffer.length));
  return res.end(buffer);
});

export const exportUploadsArchiveHandler = asyncHandler(async (_req, res) => {
  streamUploadsArchive(res);
});

export const importSiteBackupHandler = asyncHandler(async (req, res) => {
  if (!req.file?.path) {
    throw new ApiError(400, 'Please upload a .json or .json.gz backup file.');
  }
  try {
    const result = await importSiteBackupFile({
      filePath: req.file.path,
      originalName: req.file.originalname,
      mode: req.body?.mode || 'MERGE',
      oldDomain: req.body?.oldDomain || '',
      newDomain: req.body?.newDomain || '',
    });
    return res.status(200).json(new ApiResponse(200, result, 'Site backup restored'));
  } finally {
    try {
      fs.unlinkSync(req.file.path);
    } catch {
      // ignore cleanup error
    }
  }
});

export const importUploadsArchiveHandler = asyncHandler(async (req, res) => {
  if (!req.file?.path) {
    throw new ApiError(400, 'Please upload a .tar.gz uploads archive.');
  }
  try {
    const result = await importUploadsArchive(req.file.path);
    return res.status(200).json(new ApiResponse(200, result, 'Uploads archive restored'));
  } finally {
    try {
      fs.unlinkSync(req.file.path);
    } catch {
      // ignore cleanup error
    }
  }
});

export const generateNewSiteBundleHandler = asyncHandler(async (req, res) => {
  const data = generateNewSiteBundle(req.body || {});
  return res.status(200).json(new ApiResponse(200, data, 'New site bundle generated'));
});
