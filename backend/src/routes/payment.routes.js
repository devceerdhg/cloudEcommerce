import { Router } from 'express';
import {
  initSSLCommerzPayment,
  sslcommerzCancel,
  sslcommerzFail,
  sslcommerzIpn,
  sslcommerzSuccess,
} from '../controllers/payment.controller.js';
import { optionalProtect } from '../middlewares/auth.middleware.js';

const router = Router();

router.post('/sslcommerz/init', optionalProtect, initSSLCommerzPayment);
router.post('/sslcommerz/success', sslcommerzSuccess);
router.post('/sslcommerz/fail', sslcommerzFail);
router.post('/sslcommerz/cancel', sslcommerzCancel);
router.post('/sslcommerz/ipn', sslcommerzIpn);

export default router;
