import {
  checkAppUpdate,
  getCleanUpdateState,
  startAppUpdate,
} from '../services/appUpdate.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getUpdateStatusHandler = asyncHandler(async (req, res) => {
  const force = req.query.force === '1' || req.query.force === 'true';
  const data = await checkAppUpdate({ force });
  return res.status(200).json(new ApiResponse(200, data, 'Update status checked'));
});

export const getUpdateProgressHandler = asyncHandler(async (_req, res) => {
  const state = getCleanUpdateState();
  return res.status(200).json(new ApiResponse(200, { state }, 'Update progress fetched'));
});

export const startAppUpdateHandler = asyncHandler(async (_req, res) => {
  const data = await startAppUpdate();
  return res.status(202).json(new ApiResponse(202, data, 'Update started'));
});
