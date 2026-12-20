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
import { optionalProtect } from '../middlewares/auth.middleware.js';
import { isBkashConfigured } from '../services/bkash.service.js';
import { isNagadConfigured } from '../services/nagad.service.js';
import { isMockGatewayAllowed, isSslcommerzConfigured } from '../services/sslcommerz.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

const router = Router();

router.get('/methods', (_req, res) => {
  res.status(200).json(
    new ApiResponse(200, {
      cod: true,
      sslcommerz: isSslcommerzConfigured() || isMockGatewayAllowed(),
      sslcommerzMode: isSslcommerzConfigured() ? 'LIVE_OR_SANDBOX' : isMockGatewayAllowed() ? 'MOCK_SANDBOX' : 'DISABLED',
      bkash: isBkashConfigured(),
      nagad: isNagadConfigured(),
    })
  );
});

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
