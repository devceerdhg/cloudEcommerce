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

const webchatMessageLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many chat messages. Please wait a moment and try again.',
  },
});

const webchatNudgeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests. Please slow down.',
  },
});

const webchatHistoryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many history requests. Please wait a moment.',
  },
});

// Public Meta Webhook endpoints (WhatsApp Cloud API & Facebook Messenger)
router.get('/webhooks/meta', verifyMetaWebhook);
router.post('/webhooks/meta', receiveMetaWebhook);

// Public Storefront Live Chat endpoints
router.get('/webchat/history', webchatHistoryLimiter, optionalProtect, getWebchatHistory);
router.post('/webchat/nudge', webchatNudgeLimiter, optionalProtect, logWebchatNudge);
router.post('/webchat/message', webchatMessageLimiter, optionalProtect, sendWebchatMessage);
router.post('/webchat/upload', webchatUploadLimiter, optionalProtect, uploadMemory.single('file'), uploadWebchatFile);

router.use(protect, requireStaff);

router.get('/stream', requirePermission('inbox.view'), streamInbox);
router.get('/conversations', requirePermission('inbox.view'), listConversations);
router.get('/conversations/:id/messages', requirePermission('inbox.view'), getConversationMessages);
router.post('/conversations/:id/reply', requirePermission('inbox.reply'), replyToConversation);
router.patch('/conversations/:id', requirePermission('inbox.reply'), updateConversation);
router.post('/simulate-inbound', requirePermission('inbox.reply'), simulateInbound);
router.get('/settings', requireAnyPermission('inbox.channels_config', 'settings.sms_email'), getInboxSettings);
router.patch('/settings', requireAnyPermission('inbox.channels_config', 'settings.sms_email'), updateInboxSettings);
router.post('/settings/test-sms', requireAnyPermission('inbox.channels_config', 'settings.sms_email'), testSmsGateway);
router.post('/settings/test-email', requireAnyPermission('inbox.channels_config', 'settings.sms_email'), testSmtpEmail);
router.post('/settings/test-ai', requireAnyPermission('ai.training_manage', 'ai.provider_config'), testAiChat);
router.get('/settings/ai-usage', requireAnyPermission('ai.training_manage', 'ai.provider_config'), getAiUsage);
router.post('/settings/ai-usage/reset', requireAnyPermission('ai.training_manage', 'ai.provider_config'), resetAiUsage);
router.post('/settings/train-chat', requireAnyPermission('ai.training_manage', 'ai.provider_config'), trainAiChat);

// Call Center & IP PBX Softphone
router.get('/softphone/credentials', requireAnyPermission('pbx.use_softphone', 'pbx.config'), getSoftphoneCredentials);
router.get('/calls', requireAnyPermission('pbx.use_softphone', 'pbx.recordings_listen', 'inbox.view'), listCallLogs);
router.post('/calls', requireAnyPermission('pbx.use_softphone', 'inbox.reply'), createCallLog);
router.patch('/calls/:id', requireAnyPermission('pbx.use_softphone', 'inbox.reply'), updateCallLog);

export default router;
