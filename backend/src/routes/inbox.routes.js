import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import {
  createCallLog,
  getConversationMessages,
  getAiUsage,
  getInboxSettings,
  resetAiUsage,
  getSoftphoneCredentials,
  getWebchatHistory,
  listCallLogs,
  listConversations,
  logWebchatNudge,
  receiveMetaWebhook,
  replyToConversation,
  sendWebchatMessage,
  simulateInbound,
  streamInbox,
  testAiChat,
  testSmsGateway,
  testSmtpEmail,
  trainAiChat,
  updateCallLog,
  updateConversation,
  updateInboxSettings,
  uploadWebchatFile,
  verifyMetaWebhook,
} from '../controllers/inbox.controller.js';
import {
  optionalProtect,
  protect,
  requireAnyPermission,
  requirePermission,
  requireStaff,
} from '../middlewares/auth.middleware.js';
import { uploadMemory } from '../middlewares/upload.middleware.js';

const router = Router();

const webchatUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many file uploads. Please wait a few minutes and try again.',
  },
});

// Public Meta Webhook endpoints (WhatsApp Cloud API & Facebook Messenger)
router.get('/webhooks/meta', verifyMetaWebhook);
router.post('/webhooks/meta', receiveMetaWebhook);

// Public Storefront Live Chat endpoints
router.get('/webchat/history', getWebchatHistory);
router.post('/webchat/nudge', optionalProtect, logWebchatNudge);
router.post('/webchat/message', optionalProtect, sendWebchatMessage);
router.post('/webchat/upload', webchatUploadLimiter, uploadMemory.single('file'), uploadWebchatFile);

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
router.post('/settings/test-ai', requirePermission('settings.manage'), testAiChat);
router.get('/settings/ai-usage', requirePermission('settings.manage'), getAiUsage);
router.post('/settings/ai-usage/reset', requirePermission('settings.manage'), resetAiUsage);
router.post('/settings/train-chat', requirePermission('settings.manage'), trainAiChat);

// Call Center & IP PBX Softphone
router.get('/softphone/credentials', requireAnyPermission('pbx.use_softphone', 'pbx.config'), getSoftphoneCredentials);
router.get('/calls', requirePermission('customers.view'), listCallLogs);
router.post('/calls', requirePermission('customers.manage'), createCallLog);
router.patch('/calls/:id', requirePermission('customers.manage'), updateCallLog);

export default router;
