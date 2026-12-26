import { Router } from 'express';
import {
  addCrmCustomerNote,
  bulkTagCrmCustomers,
  createCustomerVipCoupon,
  deleteCrmCustomerNote,
  getCrmCustomerDetails,
  getCrmCustomers,
  updateCrmCustomer,
} from '../controllers/crm.controller.js';
import { protect, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';
import { requireModule } from '../middlewares/moduleGate.middleware.js';

const router = Router();

router.use(protect, requireStaff);

router.get('/customers', requirePermission('customers.view'), getCrmCustomers);
router.post('/customers/bulk-tag', requirePermission('customers.edit'), bulkTagCrmCustomers);
router.get('/customers/:key', requirePermission('customers.view'), getCrmCustomerDetails);
router.patch('/customers/:key', requirePermission('customers.edit'), updateCrmCustomer);
router.post('/customers/:key/notes', requirePermission('customers.edit'), addCrmCustomerNote);
router.delete('/customers/:key/notes/:noteId', requirePermission('customers.edit'), deleteCrmCustomerNote);
router.post('/customers/:key/vip-coupon', requireModule('campaigns_coupons'), requirePermission('coupons.manage'), createCustomerVipCoupon);

export default router;
