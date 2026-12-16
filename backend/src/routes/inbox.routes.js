import { Router } from 'express';
import {
  createCallLog,
  getConversationMessages,
  getInboxSettings,
  getSoftphoneCredentials,
  listCallLogs,
  listConversations,
  receiveMetaWebhook,
  replyToConversation,
  simulateInbound,
  streamInbox,
  testSmsGateway,
  testSmtpEmail,
  updateCallLog,
  updateConversation,
  updateInboxSettings,
  verifyMetaWebhook,
} from '../controllers/inbox.controller.js';
import { protect, requirePermission, requireStaff } from '../middlewares/auth.middleware.js';

const router = Router();

// Public Meta Webhook endpoints (WhatsApp Cloud API & Facebook Messenger)
router.get('/webhooks/meta', verifyMetaWebhook);
router.post('/webhooks/meta', receiveMetaWebhook);

router.use(protect, requireStaff);

router.get('/stream', requirePermission('customers.view'), streamInbox);
router.get('/conversations', requirePermission('customers.view'), listConversations);
router.get('/conversations/:id/messages', requirePermission('customers.view'), getConversationMessages);
router.post('/conversations/:id/reply', requirePermission('customers.manage'), replyToConversation);
router.patch('/conversations/:id', requirePermission('customers.manage'), updateConversation);
router.post('/simulate-inbound', requirePermission('customers.manage'), simulateInbound);
router.get('/settings', requirePermission('settings.manage'), getInboxSettings);
router.patch('/settings', requirePermission('settings.manage'), updateInboxSettings);
router.post('/settings/test-sms', requirePermission('settings.manage'), testSmsGateway);
router.post('/settings/test-email', requirePermission('settings.manage'), testSmtpEmail);

// Call Center & IP PBX Softphone
router.get('/softphone/credentials', requirePermission('customers.view'), getSoftphoneCredentials);
router.get('/calls', requirePermission('customers.view'), listCallLogs);
router.post('/calls', requirePermission('customers.manage'), createCallLog);
router.patch('/calls/:id', requirePermission('customers.manage'), updateCallLog);

export default router;
