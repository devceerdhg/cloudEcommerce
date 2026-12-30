import crypto from 'crypto';
import { Router } from 'express';
import { bkashCallback, initBkashPayment } from '../controllers/bkash.controller.js';
import { initNagadPayment, nagadCallback } from '../controllers/nagad.controller.js';
import {
  initSSLCommerzPayment,
  sslcommerzCancel,
  sslcommerzFail,
  sslcommerzIpn,
  sslcommerzSuccess,
} from '../controllers/payment.controller.js';
import { optionalProtect, protect, requirePermission } from '../middlewares/auth.middleware.js';
import { logActivity } from '../services/audit.service.js';
import { getBkashIdToken, resetBkashTokenCache } from '../services/bkash.service.js';
import { formatNagadPem } from '../services/nagad.service.js';
import {
  getAdminPaymentConfigs,
  getNagadCreds,
  getPublicPaymentMethods,
  getSslcommerzCreds,
  saveAdminPaymentConfig,
} from '../services/paymentConfig.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
const VALID_GATEWAYS = ['sslcommerz', 'bkash', 'nagad'];

router.get(
  '/methods',
  asyncHandler(async (_req, res) => {
    const methods = await getPublicPaymentMethods();
    return res.status(200).json(new ApiResponse(200, methods));
  })
);

// --- Admin Payment Gateway Setup (encrypted at rest, never exposes secrets) ---

router.get(
  '/admin/config',
  protect,
  requirePermission('settings.payments'),
  asyncHandler(async (_req, res) => {
    const configs = await getAdminPaymentConfigs();
    return res.status(200).json(new ApiResponse(200, configs, 'Payment gateway configurations loaded'));
  })
);

router.put(
  '/admin/config/:gateway',
  protect,
  requirePermission('settings.payments'),
  asyncHandler(async (req, res) => {
    const gateway = String(req.params.gateway || '').toLowerCase();
    if (!VALID_GATEWAYS.includes(gateway)) {
      throw new ApiError(400, 'Unsupported payment gateway');
    }

    const configs = await saveAdminPaymentConfig(gateway, req.body || {}, req.user._id);
    if (gateway === 'bkash') resetBkashTokenCache();

    logActivity(req, {
      action: 'payment.config_updated',
      category: 'settings',
      entityType: 'payment_gateway',
      entityLabel: gateway.toUpperCase(),
      summary: `Updated ${gateway.toUpperCase()} credentials/mode (${req.body?.mode || 'SANDBOX'})`,
    });

    return res.status(200).json(new ApiResponse(200, configs, `${gateway.toUpperCase()} configuration saved`));
  })
);

router.post(
  '/admin/config/:gateway/test',
  protect,
  requirePermission('settings.payments'),
  asyncHandler(async (req, res) => {
    const gateway = String(req.params.gateway || '').toLowerCase();
    if (!VALID_GATEWAYS.includes(gateway)) {
      throw new ApiError(400, 'Unsupported payment gateway');
    }

    if (gateway === 'bkash') {
      const { idToken, creds } = await getBkashIdToken({ forceRefresh: true });
      if (!creds.configured || !idToken) throw new ApiError(400, 'bKash credentials are incomplete');
      return res.status(200).json(new ApiResponse(200, { ok: true, mode: creds.mode }, `bKash ${creds.mode} token granted successfully!`));
    }

    if (gateway === 'sslcommerz') {
      const creds = await getSslcommerzCreds();
      if (!creds.configured) throw new ApiError(400, 'Enter Store ID and Store Password first');
      const base = creds.isLive ? 'https://securepay.sslcommerz.com' : 'https://sandbox.sslcommerz.com';
      const params = new URLSearchParams({
        tran_id: `PING-${Date.now()}`,
        store_id: creds.storeId,
        store_passwd: creds.storePasswd,
        format: 'json',
      });
      const response = await fetch(`${base}/validator/api/merchantTransIDvalidationAPI.php?${params.toString()}`);
      const data = await response.json().catch(() => ({}));
      if (String(data?.APIConnect || '').toUpperCase() === 'FAILED' || /invalid/i.test(String(data?.failedreason || ''))) {
        throw new ApiError(400, data?.failedreason || 'SSLCommerz rejected the store credentials');
      }
      return res.status(200).json(
        new ApiResponse(200, { ok: true, mode: creds.mode, apiConnect: data?.APIConnect || 'DONE' }, `SSLCommerz ${creds.mode} credentials reachable!`)
      );
    }

    if (gateway === 'nagad') {
      const creds = await getNagadCreds();
      if (!creds.configured) throw new ApiError(400, 'Enter Merchant ID, Public Key, and Private Key first');
      try {
        crypto.createPublicKey(formatNagadPem(creds.publicKey, 'PUBLIC KEY'));
        crypto.createPrivateKey(formatNagadPem(creds.privateKey, 'PRIVATE KEY'));
      } catch (err) {
        throw new ApiError(400, `Invalid RSA key format: ${err.message}`);
      }
      return res.status(200).json(
        new ApiResponse(200, { ok: true, mode: creds.mode }, `Nagad ${creds.mode} Merchant ID & RSA keys are valid!`)
      );
    }

    throw new ApiError(400, 'Unsupported payment gateway');
  })
);

// --- Public Checkout / Callback Routes ---

router.post('/sslcommerz/init', optionalProtect, initSSLCommerzPayment);
router.post('/sslcommerz/success', sslcommerzSuccess);
router.post('/sslcommerz/fail', sslcommerzFail);
router.post('/sslcommerz/cancel', sslcommerzCancel);
router.post('/sslcommerz/ipn', sslcommerzIpn);

router.post('/bkash/init', optionalProtect, initBkashPayment);
router.get('/bkash/callback', bkashCallback);

router.post('/nagad/init', optionalProtect, initNagadPayment);
router.get('/nagad/callback', nagadCallback);

export default router;
