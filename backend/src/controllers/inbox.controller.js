import crypto from 'crypto';
import { env } from '../config/env.js';
import { CrmCallLog } from '../models/crmCallLog.model.js';
import { CrmConversation } from '../models/crmConversation.model.js';
import { CrmMessage } from '../models/crmMessage.model.js';
import { getCustomer360 } from '../services/crm.service.js';
import { normalizePhoneDigits } from '../services/coupon.service.js';
import { subscribeToInboxEvents } from '../services/inboxEvents.service.js';
import {
  generateAiSupportReply,
  runAiTrainingChat,
  testAiChatSetup,
} from '../services/aiChat.service.js';
import { getAiUsageSummary, resetAiUsageSummary } from '../services/aiUsage.service.js';
import { isModuleEnabled } from '../services/hubLicense.service.js';
import { sendIncomingCallPushNotification } from '../services/pushNotification.service.js';
import { optimizeBufferToWebp } from '../utils/imageOptimizer.js';
import {
  getOmnichannelConfig,
  ingestInboundMessage,
  linkConversationToCustomer,
  saveOmnichannelConfig,
  sendOutboundMessage,
  sendTestEmail,
  sendTestSms,
} from '../services/omnichannel.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const verifyMetaWebhook = asyncHandler(async (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  if (mode === 'subscribe' && token && token === cfg.webhookVerifyToken) {
    return res.status(200).send(String(challenge || ''));
  }
  return res.status(403).send('Webhook verification failed');
});

export const receiveMetaWebhook = asyncHandler(async (req, res) => {
  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  const appSecret = String(cfg.metaAppSecret || process.env.META_APP_SECRET || '').trim();
  if (!appSecret) {
    return res
      .status(403)
      .json({ success: false, message: 'Meta App Secret is not configured for webhook verification' });
  }
  const sigHeader = String(req.headers['x-hub-signature-256'] || '').trim();
  const rawPayload = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
  const expectedSig = `sha256=${crypto.createHmac('sha256', appSecret).update(rawPayload).digest('hex')}`;
  const sigBuf = Buffer.from(sigHeader, 'utf8');
  const expBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return res.status(401).json({ success: false, message: 'Invalid webhook signature' });
  }

  const body = req.body || {};

  // WhatsApp Business Cloud API payload
  if (body.object === 'whatsapp_business_account' && Array.isArray(body.entry)) {
    for (const entry of body.entry) {
      for (const change of entry.changes || []) {
        const value = change.value || {};
        const contacts = value.contacts || [];
        const contactMap = new Map(
          contacts.map((c) => [c.wa_id, c.profile?.name || c.wa_id])
        );

        for (const msg of value.messages || []) {
          const from = msg.from;
          const contactName = contactMap.get(from) || from;
          const text = msg.text?.body || msg.button?.text || '';
          const messageType = msg.type === 'image' ? 'IMAGE' : 'TEXT';
          await ingestInboundMessage({
            channel: 'WHATSAPP',
            externalId: from,
            contactName,
            text: text || `[${msg.type || 'message'}]`,
            externalMessageId: msg.id || '',
            messageType,
          }).catch(() => {});
        }
      }
    }
  }

  // Facebook Messenger Platform payload
  if (body.object === 'page' && Array.isArray(body.entry)) {
    for (const entry of body.entry) {
      for (const event of entry.messaging || []) {
        if (event.message && !event.message.is_echo && event.sender?.id) {
          const psid = event.sender.id;
          const text = event.message.text || '';
          const firstImg = (event.message.attachments || []).find((a) => a.type === 'image');
          await ingestInboundMessage({
            channel: 'MESSENGER',
            externalId: psid,
            contactName: `Messenger #${String(psid).slice(-5)}`,
            text: text || (firstImg ? '' : '[Attachment]'),
            mediaUrl: firstImg?.payload?.url || '',
            externalMessageId: event.message.mid || '',
            messageType: firstImg ? 'IMAGE' : 'TEXT',
          }).catch(() => {});
        }
      }
    }
  }

  return res.status(200).send('EVENT_RECEIVED');
});

export const streamInbox = (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders?.();

  res.write(`event: connected\ndata: ${JSON.stringify({ ok: true })}\n\n`);

  const unsubscribe = subscribeToInboxEvents((payload) => {
    if (res.writableEnded) return;
    res.write(`event: inbox:message\ndata: ${JSON.stringify(payload)}\n\n`);
  });

  const heartbeat = setInterval(() => {
    if (!res.writableEnded) res.write(': heartbeat\n\n');
  }, 25000);

  req.on('close', () => {
    clearInterval(heartbeat);
    unsubscribe();
    if (!res.writableEnded) res.end();
  });
};

export const listConversations = asyncHandler(async (req, res) => {
  const { channel, status, unreadOnly, q } = req.query;
  const ALLOWED_CHANNELS = ['WHATSAPP', 'MESSENGER', 'WEBCHAT'];
  const filter = {
    channel:
      channel && ALLOWED_CHANNELS.includes(channel) ? channel : { $in: ALLOWED_CHANNELS },
  };
  if (status && ['OPEN', 'RESOLVED'].includes(status)) filter.status = status;
  if (unreadOnly === 'true') filter.unreadCount = { $gt: 0 };
  if (q && q.trim()) {
    const rx = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ contactName: rx }, { contactPhone: rx }, { contactEmail: rx }, { lastMessageText: rx }];
  }

  const [conversations, totalUnreadAgg, waCount, fbCount] = await Promise.all([
    CrmConversation.find(filter).sort({ lastMessageAt: -1 }).limit(80).lean(),
    CrmConversation.aggregate([
      { $match: { channel: { $in: ALLOWED_CHANNELS }, unreadCount: { $gt: 0 } } },
      { $group: { _id: null, total: { $sum: '$unreadCount' } } },
    ]),
    CrmConversation.countDocuments({ channel: 'WHATSAPP', status: 'OPEN' }),
    CrmConversation.countDocuments({ channel: 'MESSENGER', status: 'OPEN' }),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        conversations,
        stats: {
          unreadTotal: totalUnreadAgg[0]?.total || 0,
          whatsappOpen: waCount,
          messengerOpen: fbCount,
        },
      },
      'Conversations fetched'
    )
  );
});

export const getConversationMessages = asyncHandler(async (req, res) => {
  const conv = await CrmConversation.findById(req.params.id);
  if (!conv) {
    throw new ApiError(404, 'Conversation not found');
  }

  if (conv.unreadCount > 0) {
    conv.unreadCount = 0;
    await conv.save();
  }

  const [messages, customer360] = await Promise.all([
    CrmMessage.find({ conversationId: conv._id }).sort({ createdAt: 1 }).limit(200).lean(),
    conv.customerKey ? getCustomer360(conv.customerKey) : Promise.resolve(null),
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        conversation: conv.toObject(),
        messages,
        customer360,
      },
      'Conversation messages fetched'
    )
  );
});

function sanitizeSafeUrl(raw = '') {
  const s = String(raw || '').trim();
  if (!s) return '';
  if (s.startsWith('/') && !s.startsWith('//')) return s.slice(0, 300);
  if (/^https?:\/\//i.test(s)) return s.slice(0, 300);
  return '';
}

function sanitizeSuggestedProducts(list) {
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, 6)
    .map((p) => {
      const slug = String(p?.slug || '').trim().slice(0, 140);
      const url = sanitizeSafeUrl(p?.url || (slug ? `/product/${slug}` : ''));
      const title = String(p?.title || '').trim().slice(0, 160);
      if (!title || !url) return null;
      return {
        productId: String(p?.productId || p?._id || '').slice(0, 60),
        title,
        slug,
        price: Math.max(0, Number(p?.price) || 0),
        regularPrice: Math.max(0, Number(p?.regularPrice) || 0),
        stock: Math.max(0, Number(p?.stock) || 0),
        isPreOrder: Boolean(p?.isPreOrder),
        allowBackorder: Boolean(p?.allowBackorder),
        imageUrl: sanitizeSafeUrl(p?.imageUrl || ''),
        url,
      };
    })
    .filter(Boolean);
}

function sanitizeActionButtons(list) {
  if (!Array.isArray(list)) return [];
  return list
    .slice(0, 6)
    .map((b) => {
      const label = String(b?.label || '').trim().slice(0, 60);
      const url = sanitizeSafeUrl(b?.url || '');
      if (!label || !url) return null;
      return { label, url };
    })
    .filter(Boolean);
}

export const replyToConversation = asyncHandler(async (req, res) => {
  const { text, mediaUrl, suggestedProducts, actionButtons } = req.body;
  const result = await sendOutboundMessage({
    conversationId: req.params.id,
    text,
    mediaUrl,
    sender: req.user,
    suggestedProducts: sanitizeSuggestedProducts(suggestedProducts),
    actionButtons: sanitizeActionButtons(actionButtons),
  });
  return res.status(201).json(new ApiResponse(201, result, 'Reply sent'));
});

export const updateConversation = asyncHandler(async (req, res) => {
  const { status, customerKey } = req.body;
  if (customerKey) {
    const linked = await linkConversationToCustomer(req.params.id, customerKey);
    return res.status(200).json(new ApiResponse(200, linked, 'Conversation linked to CRM profile'));
  }

  const conv = await CrmConversation.findById(req.params.id);
  if (!conv) throw new ApiError(404, 'Conversation not found');

  if (status && ['OPEN', 'RESOLVED'].includes(status)) {
    conv.status = status;
  }
  await conv.save();

  return res.status(200).json(new ApiResponse(200, { conversation: conv }, 'Conversation updated'));
});

export const simulateInbound = asyncHandler(async (req, res) => {
  const { channel = 'WHATSAPP', externalId, contactName, text } = req.body;
  if (!externalId || !text) {
    throw new ApiError(400, 'Sender ID/phone and message text are required');
  }
  const result = await ingestInboundMessage({
    channel,
    externalId,
    contactName,
    text,
  });
  return res.status(201).json(new ApiResponse(201, result, 'Simulated inbound message received'));
});

export const getInboxSettings = asyncHandler(async (_req, res) => {
  const config = await getOmnichannelConfig({ includeSecrets: false });
  return res.status(200).json(new ApiResponse(200, { config }, 'Inbox settings fetched'));
});

export const updateInboxSettings = asyncHandler(async (req, res) => {
  const config = await saveOmnichannelConfig(req.body);
  return res.status(200).json(new ApiResponse(200, { config }, 'Inbox settings saved'));
});

export const testSmsGateway = asyncHandler(async (req, res) => {
  const { to, message } = req.body || {};
  if (!to) {
    throw new ApiError(400, 'Recipient phone number is required');
  }
  const result = await sendTestSms({ to, message });
  if (result.status !== 'SENT') {
    throw new ApiError(502, result.errorMessage || 'SMS test delivery failed');
  }
  return res.status(200).json(new ApiResponse(200, result, 'Test SMS sent successfully'));
});

export const testSmtpEmail = asyncHandler(async (req, res) => {
  const { to, subject, text } = req.body || {};
  if (!to) {
    throw new ApiError(400, 'Recipient email address is required');
  }
  const result = await sendTestEmail({ to, subject, text });
  if (result.status !== 'SENT') {
    throw new ApiError(502, result.errorMessage || 'SMTP test delivery failed');
  }
  return res.status(200).json(new ApiResponse(200, result, 'Test email sent successfully'));
});

export const testAiChat = asyncHandler(async (req, res) => {
  const { provider = 'auto' } = req.body || {};
  const result = await testAiChatSetup({ provider });
  return res.status(200).json(
    new ApiResponse(
      200,
      result,
      `AI test succeeded via ${String(result.provider || '').toUpperCase()} (${result.model})`
    )
  );
});

export const getAiUsage = asyncHandler(async (_req, res) => {
  const cfg = await getOmnichannelConfig({ includeSecrets: false });
  const usage = await getAiUsageSummary(cfg);
  return res.status(200).json(new ApiResponse(200, { usage }, 'AI usage fetched'));
});

export const resetAiUsage = asyncHandler(async (req, res) => {
  const provider = req.body?.provider || 'all';
  const result = await resetAiUsageSummary({ provider });
  const cfg = await getOmnichannelConfig({ includeSecrets: false });
  const usage = await getAiUsageSummary(cfg);
  return res.status(200).json(
    new ApiResponse(200, { ...result, usage }, 'AI usage counters reset')
  );
});

export const trainAiChat = asyncHandler(async (req, res) => {
  const {
    message = '',
    history = [],
    mode = 'train',
    draftEntries = null,
    strictBoundaryOverride = null,
    systemPromptOverride = null,
  } = req.body || {};
  const cleanMsg = String(message || '').trim();
  if (!cleanMsg) {
    throw new ApiError(400, 'Training message is required');
  }
  const result = await runAiTrainingChat({
    message: cleanMsg,
    history: Array.isArray(history) ? history : [],
    mode: mode === 'test' ? 'test' : 'train',
    draftEntries,
    strictBoundaryOverride,
    systemPromptOverride,
  });
  return res.status(200).json(new ApiResponse(200, result, 'AI training response generated'));
});

const HIMU_NAME = 'হিমু';
const ALLOWED_HIMU_AVATARS = new Set(['himu-1', 'himu-2', 'himu-3', 'himu-4']);
const safeHimuAvatarId = (id) => (ALLOWED_HIMU_AVATARS.has(id) ? id : 'himu-1');

const WEBCHAT_COOKIE = 'wc_sid';
const isValidWebchatSessionId = (id) => /^[a-zA-Z0-9_-]{12,100}$/.test(String(id || ''));

const signWebchatSession = (sessionId) => {
  const sig = crypto
    .createHmac('sha256', `${env.jwtAccessSecret}::webchat-sid`)
    .update(String(sessionId))
    .digest('hex')
    .slice(0, 32);
  return `${sessionId}.${sig}`;
};

const verifyWebchatSessionCookie = (cookieVal, sessionId) => {
  if (!cookieVal || !sessionId) return false;
  const expected = signWebchatSession(sessionId);
  const a = Buffer.from(String(cookieVal), 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
};

const setWebchatCookie = (res, sessionId) => {
  if (!isValidWebchatSessionId(sessionId)) return;
  res.cookie(WEBCHAT_COOKIE, signWebchatSession(sessionId), {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.cookieSameSite,
    maxAge: 30 * 86_400_000,
    path: '/',
  });
};

const canAccessWebchatConversation = (req, conv, sessionId) => {
  if (verifyWebchatSessionCookie(req.cookies?.[WEBCHAT_COOKIE], sessionId)) {
    return true;
  }
  const u = req.user;
  if (!u) return false;
  if (conv.customerId && String(conv.customerId) === String(u._id)) return true;
  if (u.email && conv.contactEmail && String(u.email).toLowerCase() === String(conv.contactEmail).toLowerCase()) {
    return true;
  }
  if (u.phone && conv.contactPhone && normalizePhoneDigits(u.phone) && normalizePhoneDigits(u.phone) === normalizePhoneDigits(conv.contactPhone)) {
    return true;
  }
  return false;
};

function sanitizeBrowsingContext(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const recentProducts = Array.isArray(raw.recentProducts)
    ? raw.recentProducts
        .slice(0, 5)
        .map((item) => String(item || '').trim().slice(0, 80))
        .filter(Boolean)
    : [];
  return {
    currentPath: String(raw.currentPath || '').trim().slice(0, 120),
    currentProductTitle: String(raw.currentProductTitle || '').trim().slice(0, 120),
    recentProducts,
    cartCount: Math.max(0, Math.min(99, Number(raw.cartCount) || 0)),
    cartTotal: Math.max(0, Number(raw.cartTotal) || 0),
  };
}

export const getWebchatHistory = asyncHandler(async (req, res) => {
  const sessionId = String(req.query.sessionId || '').trim();
  const cfg = await getOmnichannelConfig({ includeSecrets: false });
  const himuAvatarId = safeHimuAvatarId(cfg.himuAvatarId);
  const aiChatEnabled = Boolean(cfg.aiChatEnabled && (await isModuleEnabled('ai_support_bot')));

  if (!sessionId || !isValidWebchatSessionId(sessionId)) {
    return res.status(200).json(
      new ApiResponse(
        200,
        { messages: [], himuAvatarId, aiChatEnabled, agentName: HIMU_NAME, sessionReset: Boolean(sessionId) },
        'Empty session'
      )
    );
  }
  const conv = await CrmConversation.findOne({ channel: 'WEBCHAT', externalId: sessionId }).lean();
  if (!conv) {
    setWebchatCookie(res, sessionId);
    return res.status(200).json(
      new ApiResponse(
        200,
        { messages: [], himuAvatarId, aiChatEnabled, agentName: HIMU_NAME },
        'No chat history yet'
      )
    );
  }
  if (!canAccessWebchatConversation(req, conv, sessionId)) {
    return res.status(200).json(
      new ApiResponse(
        200,
        { messages: [], himuAvatarId, agentName: HIMU_NAME, sessionReset: true },
        'New chat session required'
      )
    );
  }
  setWebchatCookie(res, sessionId);
  const rawMessages = await CrmMessage.find({ conversationId: conv._id })
    .sort({ createdAt: 1 })
    .limit(50)
    .populate('senderId', 'name avatar')
    .select('direction text mediaUrl senderName senderId suggestedProducts actionButtons createdAt')
    .lean();

  const activeAgentsMap = new Map();
  const messages = rawMessages.map((m) => {
    const isInbound = m.direction === 'INBOUND';
    const isHumanAgent = !isInbound && Boolean(m.senderId && m.senderId._id);
    const resolvedName = isInbound
      ? m.senderName || ''
      : isHumanAgent
        ? m.senderId?.name || m.senderName || 'Support Team'
        : HIMU_NAME;
    const resolvedAvatar = isHumanAgent ? m.senderId?.avatar || '' : '';
    if (isHumanAgent) {
      const agentKey = String(m.senderId._id);
      if (!activeAgentsMap.has(agentKey)) {
        activeAgentsMap.set(agentKey, {
          id: agentKey,
          name: resolvedName,
          avatar: resolvedAvatar,
        });
      }
    }
    return {
      _id: m._id,
      direction: m.direction,
      text: m.text,
      mediaUrl: m.mediaUrl || '',
      senderName: resolvedName,
      senderAvatar: resolvedAvatar,
      isHumanAgent,
      suggestedProducts: Array.isArray(m.suggestedProducts) ? m.suggestedProducts : [],
      actionButtons: Array.isArray(m.actionButtons) ? m.actionButtons : [],
      createdAt: m.createdAt,
    };
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        conversationId: conv._id,
        himuAvatarId,
        aiChatEnabled,
        agentName: HIMU_NAME,
        activeAgents: Array.from(activeAgentsMap.values()),
        messages,
      },
      'Webchat history fetched'
    )
  );
});

export const logWebchatNudge = asyncHandler(async (req, res) => {
  const cfg = await getOmnichannelConfig({ includeSecrets: false });
  if (!cfg.aiChatEnabled || !(await isModuleEnabled('ai_support_bot'))) {
    return res.status(200).json(new ApiResponse(200, { skipped: true }, 'AI chatbot is disabled'));
  }
  const sessionId = String(req.body?.sessionId || '').trim();
  const message = String(req.body?.message || '').trim().slice(0, 600);
  if (!isValidWebchatSessionId(sessionId) || !message) {
    throw new ApiError(400, 'Valid session ID and message are required');
  }

  const loggedInUser = req.user || null;
  const contactName = String(
    loggedInUser?.name || req.body?.customerName || 'Guest Visitor'
  )
    .trim()
    .slice(0, 80);
  const contactPhone = String(loggedInUser?.phone || req.body?.customerPhone || '')
    .trim()
    .slice(0, 30);
  const contactEmail = String(loggedInUser?.email || '').trim().slice(0, 120);

  let conv = await CrmConversation.findOne({ channel: 'WEBCHAT', externalId: sessionId });
  if (conv && !canAccessWebchatConversation(req, conv, sessionId)) {
    throw new ApiError(403, 'Chat session expired. Please refresh to start a new chat.');
  }
  setWebchatCookie(res, sessionId);
  if (!conv) {
    conv = await CrmConversation.create({
      channel: 'WEBCHAT',
      externalId: sessionId,
      contactName,
      contactPhone,
      contactEmail,
      customerId: loggedInUser?._id || null,
      status: 'OPEN',
      unreadCount: 0,
      lastMessageText: message.slice(0, 200),
      lastMessageAt: new Date(),
    });
  } else {
    const update = { status: 'OPEN' };
    if (contactName && contactName !== 'Guest Visitor' && conv.contactName === 'Guest Visitor') {
      update.contactName = contactName;
    }
    if (contactPhone && !conv.contactPhone) update.contactPhone = contactPhone;
    if (contactEmail && !conv.contactEmail) update.contactEmail = contactEmail;
    if (loggedInUser?._id && !conv.customerId) update.customerId = loggedInUser._id;
    await CrmConversation.findByIdAndUpdate(conv._id, { $set: update });
  }

  // Deduplicate if the exact same proactive message was already logged recently
  const recentDup = await CrmMessage.findOne({
    conversationId: conv._id,
    direction: 'OUTBOUND',
    text: message,
    createdAt: { $gte: new Date(Date.now() - 10 * 60 * 1000) },
  }).lean();

  if (!recentDup) {
    await sendOutboundMessage({
      conversationId: conv._id,
      text: message,
      sender: {
        _id: null,
        name: HIMU_NAME,
        role: 'SUPPORT',
      },
    });
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      { conversationId: conv._id, logged: !recentDup },
      'Proactive message synced to inbox'
    )
  );
});

function detectImageMagic(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // GIF: GIF87a / GIF89a
  const sig6 = buf.subarray(0, 6).toString('ascii');
  if (sig6 === 'GIF87a' || sig6 === 'GIF89a') return 'image/gif';
  // WebP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export const uploadWebchatFile = asyncHandler(async (req, res) => {
  const sessionId = String(req.body?.sessionId || req.headers['x-webchat-session'] || '').trim();
  if (!isValidWebchatSessionId(sessionId)) {
    throw new ApiError(400, 'Valid chat session ID is required to upload files');
  }
  const existingConv = await CrmConversation.findOne({ channel: 'WEBCHAT', externalId: sessionId }).lean();
  if (existingConv && !canAccessWebchatConversation(req, existingConv, sessionId)) {
    throw new ApiError(403, 'Chat session expired. Please refresh to start a new chat.');
  }
  setWebchatCookie(res, sessionId);

  if (!req.file) {
    throw new ApiError(400, 'Please select a file to upload');
  }
  const { buffer, size, originalname } = req.file;

  if (!buffer || buffer.length < 12 || size > 5 * 1024 * 1024) {
    throw new ApiError(400, 'Only valid JPG, PNG, WebP, or GIF images up to 5MB are allowed');
  }

  if (!detectImageMagic(buffer)) {
    throw new ApiError(400, 'Only valid JPG, PNG, WebP, or GIF images up to 5MB are allowed');
  }

  const optimized = await optimizeBufferToWebp(buffer, {
    preset: 'chat',
    fit: 'inside',
    quality: 60,
    prefix: 'chat',
  });
  return res.status(201).json(
    new ApiResponse(
      201,
      {
        url: optimized.url,
        format: 'webp',
        size: optimized.size || size,
        originalSize: size,
        name: originalname,
      },
      'Image compressed and uploaded'
    )
  );
});

export const sendWebchatMessage = asyncHandler(async (req, res) => {
  const sessionId = String(req.body?.sessionId || '').trim();
  const message = String(req.body?.message || '').trim().slice(0, 1000);
  const mediaUrl = String(req.body?.mediaUrl || '').trim().slice(0, 500);
  const loggedInUser = req.user || null;
  const visitorAuth = loggedInUser
    ? {
        isLoggedIn: true,
        userId: String(loggedInUser._id),
        name: loggedInUser.name || '',
        phone: loggedInUser.phone || '',
        email: loggedInUser.email || '',
        addresses: Array.isArray(loggedInUser.addresses) ? loggedInUser.addresses : [],
        createdAt: loggedInUser.createdAt || null,
      }
    : {
        isLoggedIn: false,
        userId: '',
        name: '',
        phone: '',
        email: '',
        addresses: [],
        createdAt: null,
      };

  const customerName = String(
    loggedInUser?.name || req.body?.customerName || 'Guest Visitor'
  )
    .trim()
    .slice(0, 80);
  const customerPhone = String(loggedInUser?.phone || req.body?.customerPhone || '')
    .trim()
    .slice(0, 30);
  const customerEmail = String(loggedInUser?.email || '').trim().slice(0, 120);

  if (!isValidWebchatSessionId(sessionId) || (!message && !mediaUrl)) {
    throw new ApiError(400, 'Valid session ID and message or attachment are required');
  }

  const existingConv = await CrmConversation.findOne({ channel: 'WEBCHAT', externalId: sessionId }).lean();
  if (existingConv && !canAccessWebchatConversation(req, existingConv, sessionId)) {
    throw new ApiError(403, 'Chat session expired. Please refresh to start a new chat.');
  }
  setWebchatCookie(res, sessionId);

  const inbound = await ingestInboundMessage({
    channel: 'WEBCHAT',
    externalId: sessionId,
    contactName: customerName,
    contactPhone: customerPhone,
    contactEmail: customerEmail,
    messageType: mediaUrl ? 'IMAGE' : 'TEXT',
    text: message || '[Attachment]',
    mediaUrl,
    externalMessageId: `wc_in_${Date.now()}`,
  });

  const convId = inbound.conversation._id;
  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  const himuAvatarId = safeHimuAvatarId(cfg.himuAvatarId);
  const browsingContext = sanitizeBrowsingContext(req.body?.browsingContext);

  let replyText =
    'আপনার মেসেজটি পেয়েছি। আমাদের সাপোর্ট টিমের একজন প্রতিনিধি খুব শিগগিরই এখানে রিপ্লাই দেবেন।';
  let suggestedProducts = [];
  let actionButtons = [];
  let usedAi = false;
  let needsHandoff = false;

  if (cfg.aiChatEnabled && (await isModuleEnabled('ai_support_bot'))) {
    try {
      const recent = await CrmMessage.find({ conversationId: convId })
        .sort({ createdAt: -1 })
        .limit(10)
        .select('direction text')
        .lean();
      const history = recent.reverse().slice(0, -1);
      const aiInput = mediaUrl
        ? `${message || 'Customer sent an attachment/image.'}\n[Note: Customer attached a file/image: ${mediaUrl}]`
        : message;
      const aiRes = await generateAiSupportReply({
        message: aiInput,
        history,
        cfg,
        visitorAuth,
        browsingContext,
      });
      replyText = aiRes.reply;
      suggestedProducts = sanitizeSuggestedProducts(aiRes.suggestedProducts);
      actionButtons = sanitizeActionButtons(aiRes.actionButtons);
      usedAi = true;
      needsHandoff = Boolean(aiRes.needsHandoff);
    } catch {
      needsHandoff = true;
    }
  } else {
    needsHandoff = true;
  }

  if (usedAi) {
    await sendOutboundMessage({
      conversationId: convId,
      text: replyText,
      sender: {
        _id: null,
        name: HIMU_NAME,
        role: 'SUPPORT',
      },
      suggestedProducts,
      actionButtons,
    });
  }

  if (needsHandoff) {
    await CrmConversation.findByIdAndUpdate(convId, {
      $set: {
        status: 'OPEN',
        unreadCount: 1,
        lastMessageText: `[Live Support] ${message}`.slice(0, 200),
      },
    });
  }

  return res.status(201).json(
    new ApiResponse(
      201,
      {
        conversationId: convId,
        reply: replyText,
        suggestedProducts,
        actionButtons,
        senderName: HIMU_NAME,
        senderAvatar: '',
        himuAvatarId,
        isHumanAgent: false,
      },
      'Message processed'
    )
  );
});

export const getSoftphoneCredentials = asyncHandler(async (_req, res) => {
  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        pbxEnabled: Boolean(cfg.pbxEnabled),
        pbxProvider: cfg.pbxProvider || 'freepbx',
        pbxWssUrl: cfg.pbxWssUrl || '',
        pbxSipDomain: cfg.pbxSipDomain || '',
        pbxExtension: cfg.pbxExtension || '',
        pbxAuthUser: cfg.pbxAuthUser || '',
        pbxPassword: cfg.pbxEnabled ? cfg.pbxPassword || '' : '',
        pbxDisplayName: cfg.pbxDisplayName || '',
        pbxStunServer: cfg.pbxStunServer || 'stun:stun.l.google.com:19302',
        pbxTurnServer: cfg.pbxTurnServer || '',
        pbxTurnUsername: cfg.pbxTurnUsername || '',
        pbxTurnPassword: cfg.pbxEnabled ? cfg.pbxTurnPassword || '' : '',
      },
      'Softphone credentials fetched'
    )
  );
});

export const listCallLogs = asyncHandler(async (req, res) => {
  const { direction, status, phone, limit = 50 } = req.query;
  const filter = {};
  if (direction && ['INBOUND', 'OUTBOUND'].includes(direction)) filter.direction = direction;
  if (status) filter.status = status;
  if (phone && phone.trim()) {
    const rx = new RegExp(phone.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ phoneNumber: rx }, { contactName: rx }, { notes: rx }];
  }

  const calls = await CrmCallLog.find(filter)
    .sort({ createdAt: -1 })
    .limit(Math.min(Number(limit) || 50, 100))
    .lean();

  return res.status(200).json(new ApiResponse(200, { calls }, 'Call logs fetched'));
});

export const createCallLog = asyncHandler(async (req, res) => {
  const {
    direction = 'OUTBOUND',
    provider = 'freepbx',
    extension = '',
    phoneNumber,
    status = 'RINGING',
    orderId = null,
    mode = 'WEBRTC',
    notes = '',
    disposition = 'NONE',
  } = req.body || {};

  if (!phoneNumber) {
    throw new ApiError(400, 'Phone number is required');
  }

  const norm = normalizePhoneDigits(phoneNumber);
  const customerKey = norm ? `phone:${norm}` : '';
  const customer360 = customerKey ? await getCustomer360(customerKey) : null;

  const call = await CrmCallLog.create({
    direction,
    provider,
    extension,
    phoneNumber: norm || String(phoneNumber).trim(),
    customerKey,
    contactName: customer360?.customer?.name || norm || String(phoneNumber).trim(),
    status,
    orderId: orderId || null,
    mode,
    notes,
    disposition,
    agentId: req.user?._id || null,
    agentName: req.user?.name || 'Agent',
    startedAt: new Date(),
  });

  if (direction === 'INBOUND') {
    sendIncomingCallPushNotification(call.toObject()).catch(() => {});
  }

  return res.status(201).json(
    new ApiResponse(201, { call: call.toObject(), customer360 }, 'Call log created')
  );
});

export const updateCallLog = asyncHandler(async (req, res) => {
  const call = await CrmCallLog.findById(req.params.id);
  if (!call) {
    throw new ApiError(404, 'Call log not found');
  }

  const { status, durationSeconds, disposition, notes, endedAt } = req.body || {};
  if (status) call.status = status;
  if (durationSeconds !== undefined) call.durationSeconds = Math.max(0, Number(durationSeconds) || 0);
  if (disposition) call.disposition = disposition;
  if (notes !== undefined) call.notes = String(notes).trim();
  if (endedAt) call.endedAt = new Date(endedAt);

  await call.save();
  return res.status(200).json(new ApiResponse(200, { call: call.toObject() }, 'Call log updated'));
});
