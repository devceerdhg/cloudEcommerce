import { isModuleEnabled } from '../services/hubLicense.service.js';
import { ApiError } from '../utils/ApiError.js';

/**
 * Hard 403 gate for admin/staff/mutating endpoints backed by a licensed Cloud E Store module.
 * In STANDALONE mode, all modules default to enabled.
 */
export const requireModule = (moduleKey) => async (_req, _res, next) => {
  try {
    const enabled = await isModuleEnabled(moduleKey);
    if (!enabled) {
      return next(
        new ApiError(
          403,
          `Module "${moduleKey}" is not installed. Enable it from Admin → Modules Marketplace.`
        )
      );
    }
    return next();
  } catch (err) {
    return next(err);
  }
};

/**
 * Storefront-safe soft gate for public read/evaluate endpoints.
 * Calls `onDisabled(req, res, next)` cleanly instead of leaking internal 403 marketplace errors to shoppers.
 */
export const softModuleGate = (moduleKey, onDisabled) => async (req, res, next) => {
  try {
    const enabled = await isModuleEnabled(moduleKey);
    if (!enabled) {
      return onDisabled(req, res, next);
    }
    return next();
  } catch (err) {
    return next(err);
  }
};
