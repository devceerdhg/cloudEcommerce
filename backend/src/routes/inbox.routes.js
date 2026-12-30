import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { createRateLimitStore } from '../config/redis.js';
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
import { requireModule, softModuleGate } from '../middlewares/moduleGate.middleware.js';
import { uploadMemory } from '../middlewares/upload.middleware.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';

const router = Router();

const webchatUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  store: createRateLimitStore('rl:webchat-upload:'),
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
  store: createRateLimitStore('rl:webchat-msg:'),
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
  store: createRateLimitStore('rl:webchat-nudge:'),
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
  store: createRateLimitStore('rl:webchat-hist:'),
  message: {
    success: false,
    message: 'Too many history requests. Please wait a moment.',
  },
});

const webchatDisabledRes = (_req, res) =>
  res.status(200).json(new ApiResponse(200, { messages: [], disabled: true }, 'Live chat disabled'));

// Public Meta Webhook endpoints (WhatsApp Cloud API & Facebook Messenger)
router.get(
  '/webhooks/meta',
  softModuleGate('omnichannel_inbox', (_req, _res, next) => next(new ApiError(404, 'Webhook disabled'))),
  verifyMetaWebhook
);
router.post(
  '/webhooks/meta',
  softModuleGate('omnichannel_inbox', (_req, _res, next) => next(new ApiError(404, 'Webhook disabled'))),
  receiveMetaWebhook
);

// Public Storefront Live Chat endpoints
router.get('/webchat/history', softModuleGate('omnichannel_inbox', webchatDisabledRes), webchatHistoryLimiter, optionalProtect, getWebchatHistory);
router.post('/webchat/nudge', softModuleGate('omnichannel_inbox', webchatDisabledRes), webchatNudgeLimiter, optionalProtect, logWebchatNudge);
router.post('/webchat/message', softModuleGate('omnichannel_inbox', webchatDisabledRes), webchatMessageLimiter, optionalProtect, sendWebchatMessage);
router.post('/webchat/upload', softModuleGate('omnichannel_inbox', webchatDisabledRes), webchatUploadLimiter, optionalProtect, uploadMemory.single('file'), uploadWebchatFile);

router.use(protect, requireStaff);

router.get('/stream', requireModule('omnichannel_inbox'), requirePermission('inbox.view'), streamInbox);
router.get('/conversations', requireModule('omnichannel_inbox'), requirePermission('inbox.view'), listConversations);
router.get('/conversations/:id/messages', requireModule('omnichannel_inbox'), requirePermission('inbox.view'), getConversationMessages);
router.post('/conversations/:id/reply', requireModule('omnichannel_inbox'), requirePermission('inbox.reply'), replyToConversation);
router.patch('/conversations/:id', requireModule('omnichannel_inbox'), requireAnyPermission('inbox.reply', 'inbox.assign_transfer', 'ai.toggle_handover'), updateConversation);
router.post('/simulate-inbound', requireModule('omnichannel_inbox'), requirePermission('inbox.reply'), simulateInbound);
// Core SMS/Email notification settings remain accessible for transactional order alerts
router.get('/settings', requireAnyPermission('inbox.channels_config', 'settings.sms_email'), getInboxSettings);
router.patch('/settings', requireAnyPermission('inbox.channels_config', 'settings.sms_email'), updateInboxSettings);
router.post('/settings/test-sms', requireAnyPermission('inbox.channels_config', 'settings.sms_email'), testSmsGateway);
router.post('/settings/test-email', requireAnyPermission('inbox.channels_config', 'settings.sms_email'), testSmtpEmail);
// AI Support Bot (Himu) endpoints
router.post('/settings/test-ai', requireModule('ai_support_bot'), requireAnyPermission('ai.training_manage', 'ai.provider_config'), testAiChat);
router.get('/settings/ai-usage', requireModule('ai_support_bot'), requireAnyPermission('ai.training_manage', 'ai.provider_config'), getAiUsage);
router.post('/settings/ai-usage/reset', requireModule('ai_support_bot'), requireAnyPermission('ai.training_manage', 'ai.provider_config'), resetAiUsage);
router.post('/settings/train-chat', requireModule('ai_support_bot'), requireAnyPermission('ai.training_manage', 'ai.provider_config'), trainAiChat);

// Call Center & IP PBX Softphone
router.get('/softphone/credentials', requireModule('pbx_softphone'), requireAnyPermission('pbx.use_softphone', 'pbx.config'), getSoftphoneCredentials);
router.get('/calls', requireModule('pbx_softphone'), requireAnyPermission('pbx.use_softphone', 'pbx.recordings_listen', 'inbox.view'), listCallLogs);
router.post('/calls', requireModule('pbx_softphone'), requireAnyPermission('pbx.use_softphone', 'inbox.reply'), createCallLog);
router.patch('/calls/:id', requireModule('pbx_softphone'), requireAnyPermission('pbx.use_softphone', 'inbox.reply'), updateCallLog);

export default router;
