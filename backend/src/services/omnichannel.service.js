import crypto from 'crypto';
import nodemailer from 'nodemailer';
import { CrmConversation } from '../models/crmConversation.model.js';
import { CrmMessage } from '../models/crmMessage.model.js';
import { CustomerProfile } from '../models/customerProfile.model.js';
import { StoreConfig } from '../models/storeConfig.model.js';
import { normalizePhoneDigits } from './coupon.service.js';
import { getCustomer360 } from './crm.service.js';
import { publishInboxEvent } from './inboxEvents.service.js';
import { ApiError } from '../utils/ApiError.js';

const DEFAULT_QUICK_REPLIES = [
  {
    id: 'qr-confirm',
    title: 'Order Confirmation',
    text: 'Assalamu Alaikum! Thank you for your order with us. Your parcel is being prepared and will be dispatched soon.',
  },
  {
    id: 'qr-delivery',
    title: 'Delivery Time',
    text: 'Inside Dhaka delivery takes 24–48 hours, and outside Dhaka takes 2–4 working days via Steadfast/Pathao.',
  },
  {
    id: 'qr-cod',
    title: 'COD Info',
    text: 'Yes, Cash on Delivery is available nationwide! You can check your parcel before paying the rider.',
  },
];

const DEFAULT_AUTOMATED_TEMPLATES = {
  ORDER_PLACED: {
    enabled: true,
    title: 'New Order Confirmation Request',
    metaTemplateName: '',
    metaLanguage: 'en',
    body: 'Assalamu Alaikum {{customerName}}! Thank you for ordering from {{storeName}}.\n\nOrder #: {{orderNumber}}\nItems: {{itemsSummary}}\nTotal Payable: ৳{{totalAmount}} ({{paymentMethod}})\n\nPlease reply YES to confirm your order.',
    smsBody: '{{storeName}}: Order {{orderNumber}} received! Total Tk {{totalAmount}} ({{paymentMethod}}). We will confirm shortly.',
    emailSubject: 'Order Received: {{orderNumber}} - {{storeName}}',
    emailBody: 'Assalamu Alaikum {{customerName}},\n\nThank you for ordering from {{storeName}}!\n\nOrder Number: {{orderNumber}}\nItems: {{itemsSummary}}\nTotal Payable: ৳{{totalAmount}} ({{paymentMethod}})\nDelivery City: {{city}}\n\nOur team will confirm your order shortly.',
  },
  ORDER_CONFIRMED: {
    enabled: true,
    title: 'Order Confirmed',
    metaTemplateName: '',
    metaLanguage: 'en',
    body: 'Hello {{customerName}}, your order {{orderNumber}} (৳{{totalAmount}}) is confirmed! We are packing your parcel.',
    smsBody: '{{storeName}}: Your order {{orderNumber}} (Tk {{totalAmount}}) is CONFIRMED and being packed.',
    emailSubject: 'Order Confirmed: {{orderNumber}} - {{storeName}}',
    emailBody: 'Hello {{customerName}},\n\nGreat news! Your order {{orderNumber}} (৳{{totalAmount}}) has been confirmed and is now being packed for dispatch.',
  },
  ORDER_PROCESSING: {
    enabled: true,
    title: 'Order Processing',
    metaTemplateName: '',
    metaLanguage: 'en',
    body: 'Hello {{customerName}}, your order {{orderNumber}} is currently being prepared and packed by {{storeName}}.',
    smsBody: '{{storeName}}: Your order {{orderNumber}} is now PROCESSING and will be dispatched soon.',
    emailSubject: 'Order Processing: {{orderNumber}} - {{storeName}}',
    emailBody: 'Hello {{customerName}},\n\nYour order {{orderNumber}} is currently being packed and prepared for dispatch.',
  },
  ORDER_SHIPPED: {
    enabled: true,
    title: 'Order Shipped',
    metaTemplateName: '',
    metaLanguage: 'en',
    body: 'Good news {{customerName}}! Your order {{orderNumber}} has been handed over to {{courierName}}.\nTracking: {{trackingNumber}}\n{{trackingUrl}}',
    smsBody: '{{storeName}}: Order {{orderNumber}} shipped via {{courierName}}. Tracking: {{trackingNumber}} {{trackingUrl}}',
    emailSubject: 'Order Shipped: {{orderNumber}} - {{storeName}}',
    emailBody: 'Hello {{customerName}},\n\nYour order {{orderNumber}} has been handed over to {{courierName}}.\nTracking Number: {{trackingNumber}}\nTrack here: {{trackingUrl}}',
  },
  ORDER_DELIVERED: {
    enabled: true,
    title: 'Order Delivered',
    metaTemplateName: '',
    metaLanguage: 'en',
    body: 'Thank you {{customerName}}! Your order {{orderNumber}} has been delivered. Hope you love shopping with {{storeName}}!',
    smsBody: '{{storeName}}: Order {{orderNumber}} delivered! Thank you for shopping with us.',
    emailSubject: 'Order Delivered: {{orderNumber}} - {{storeName}}',
    emailBody: 'Hello {{customerName}},\n\nYour order {{orderNumber}} has been delivered. Thank you for shopping with {{storeName}}!',
  },
  ORDER_CANCELLED: {
    enabled: true,
    title: 'Order Cancelled',
    metaTemplateName: '',
    metaLanguage: 'en',
    body: 'Hello {{customerName}}, your order {{orderNumber}} at {{storeName}} has been cancelled. Reply if you need any help.',
    smsBody: '{{storeName}}: Your order {{orderNumber}} has been cancelled. Contact us if you have any questions.',
    emailSubject: 'Order Cancelled: {{orderNumber}} - {{storeName}}',
    emailBody: 'Hello {{customerName}},\n\nYour order {{orderNumber}} at {{storeName}} has been cancelled. Please reach out if you would like to reorder or need assistance.',
  },
  FRAUD_OTP: {
    enabled: true,
    title: 'Fraud Shield OTP Verification',
    metaTemplateName: '',
    metaLanguage: 'en',
    body: '{{storeName}}: Your order {{orderNumber}} verification OTP is {{otpCode}}. Valid for {{expiryMinutes}} minutes.',
    smsBody: '{{storeName}}: Your order {{orderNumber}} verification OTP is {{otpCode}}. Valid for {{expiryMinutes}} minutes.',
    emailSubject: 'Order Verification OTP: {{orderNumber}} - {{storeName}}',
    emailBody: 'Hello {{customerName}},\n\nYour verification OTP for order {{orderNumber}} is {{otpCode}}. Valid for {{expiryMinutes}} minutes.',
  },
};

const DEFAULT_OMNICHANNEL_CONFIG = {
  webhookVerifyToken: `mr_verify_${crypto.randomBytes(8).toString('hex')}`,
  whatsappEnabled: false,
  whatsappPhoneNumberId: '',
  whatsappWabaId: '',
  whatsappAccessToken: '',
  whatsappDisplayPhone: '',
  messengerEnabled: false,
  messengerPageId: '',
  messengerPageName: '',
  messengerAccessToken: '',
  autoOrderConfirmation: true,
  autoStatusUpdates: false,
  smsEnabled: false,
  smsProvider: 'bulksmsbd',
  smsApiKey: '',
  smsApiSecret: '',
  smsSenderId: '',
  smsCustomUrl: '',
  smsCustomMethod: 'POST',
  smsAutoOrderConfirmation: true,
  smsAutoStatusUpdates: false,
  smsAdminAlertEnabled: false,
  smsAdminAlertPhones: '',
  smsAdminAlertTemplate:
    '{{storeName}} NEW ORDER {{orderNumber}}! {{customerName}} ({{customerPhone}}), Tk {{totalAmount}} ({{paymentMethod}}), {{city}}.',
  smsStatusToggles: {
    ORDER_PLACED: true,
    ORDER_CONFIRMED: true,
    ORDER_PROCESSING: false,
    ORDER_SHIPPED: true,
    ORDER_DELIVERED: true,
    ORDER_CANCELLED: false,
  },
  emailEnabled: false,
  smtpHost: '',
  smtpPort: 587,
  smtpSecure: false,
  smtpUser: '',
  smtpPass: '',
  smtpFromName: '',
  smtpFromEmail: '',
  smtpReplyTo: '',
  emailAutoOrderConfirmation: true,
  emailAutoStatusUpdates: false,
  pbxEnabled: false,
  pbxProvider: 'freepbx',
  pbxWssUrl: '',
  pbxSipDomain: '',
  pbxExtension: '',
  pbxAuthUser: '',
  pbxPassword: '',
  pbxDisplayName: '',
  pbxStunServer: 'stun:stun.l.google.com:19302',
  pbxTurnServer: '',
  pbxTurnUsername: '',
  pbxTurnPassword: '',
  aiChatEnabled: false,
  aiStrictBoundaryMode: false,
  aiPrimaryProvider: 'gemini',
  aiGeminiModel: 'gemini-3.5-flash-lite',
  aiFunnelGeminiModel: 'gemini-3.5-flash-lite',
  aiFunnelFallbackModels: ['gemini-flash-lite-latest', 'gemini-3.1-flash-lite'],
  aiGroqModel: 'qwen/qwen3.8-27b',
  aiGeminiKeys: [],
  aiGroqKeys: [],
  aiSystemPrompt: '',
  aiTrainingEntries: [],
  automatedTemplates: DEFAULT_AUTOMATED_TEMPLATES,
  quickReplies: DEFAULT_QUICK_REPLIES,
};

function maskSecret(token = '') {
  const s = String(token || '').trim();
  if (!s) return '';
  if (s.length <= 10) return '••••••••';
  return `${s.slice(0, 6)}••••••${s.slice(-4)}`;
}

export async function getOmnichannelConfig({ includeSecrets = false } = {}) {
  let doc = await StoreConfig.findOne({ key: 'default' }).lean();
  if (!doc) {
    doc = (await StoreConfig.create({ key: 'default' })).toObject();
  }
  const mergedTemplates = {};
  Object.keys(DEFAULT_AUTOMATED_TEMPLATES).forEach((k) => {
    mergedTemplates[k] = {
      ...DEFAULT_AUTOMATED_TEMPLATES[k],
      ...(doc.omnichannelConfig?.automatedTemplates?.[k] || {}),
    };
  });

  const merged = {
    ...DEFAULT_OMNICHANNEL_CONFIG,
    ...(doc.omnichannelConfig || {}),
    automatedTemplates: mergedTemplates,
    quickReplies:
      Array.isArray(doc.omnichannelConfig?.quickReplies) && doc.omnichannelConfig.quickReplies.length > 0
        ? doc.omnichannelConfig.quickReplies
        : DEFAULT_QUICK_REPLIES,
  };

  if (includeSecrets) return merged;

  return {
    ...merged,
    whatsappHasToken: Boolean(merged.whatsappAccessToken),
    messengerHasToken: Boolean(merged.messengerAccessToken),
    smsHasApiKey: Boolean(merged.smsApiKey),
    smsHasApiSecret: Boolean(merged.smsApiSecret),
    smtpHasPass: Boolean(merged.smtpPass),
    pbxHasPassword: Boolean(merged.pbxPassword),
    pbxHasTurnPassword: Boolean(merged.pbxTurnPassword),
    whatsappAccessToken: maskSecret(merged.whatsappAccessToken),
    messengerAccessToken: maskSecret(merged.messengerAccessToken),
    smsApiKey: maskSecret(merged.smsApiKey),
    smsApiSecret: maskSecret(merged.smsApiSecret),
    smtpPass: maskSecret(merged.smtpPass),
    pbxPassword: maskSecret(merged.pbxPassword),
    pbxTurnPassword: maskSecret(merged.pbxTurnPassword),
    aiGeminiKeys: (Array.isArray(merged.aiGeminiKeys) ? merged.aiGeminiKeys : []).map((k, idx) => ({
      id: k?.id || `gem_${idx}`,
      label: k?.label || `Gemini Key ${idx + 1}`,
      key: maskSecret(k?.key || ''),
      hasKey: Boolean(k?.key),
      enabled: k?.enabled !== false,
    })),
    aiGroqKeys: (Array.isArray(merged.aiGroqKeys) ? merged.aiGroqKeys : []).map((k, idx) => ({
      id: k?.id || `groq_${idx}`,
      label: k?.label || `Groq Key ${idx + 1}`,
      key: maskSecret(k?.key || ''),
      hasKey: Boolean(k?.key),
      enabled: k?.enabled !== false,
    })),
  };
}

export async function saveOmnichannelConfig(patch = {}) {
  const current = await getOmnichannelConfig({ includeSecrets: true });
  const next = { ...current };

  const directFields = [
    'webhookVerifyToken',
    'whatsappEnabled',
    'whatsappPhoneNumberId',
    'whatsappWabaId',
    'whatsappDisplayPhone',
    'messengerEnabled',
    'messengerPageId',
    'messengerPageName',
    'autoOrderConfirmation',
    'autoStatusUpdates',
    'smsEnabled',
    'smsProvider',
    'smsSenderId',
    'smsCustomUrl',
    'smsCustomMethod',
    'smsAutoOrderConfirmation',
    'smsAutoStatusUpdates',
    'smsAdminAlertEnabled',
    'smsAdminAlertPhones',
    'smsAdminAlertTemplate',
    'smsStatusToggles',
    'emailEnabled',
    'smtpHost',
    'smtpPort',
    'smtpSecure',
    'smtpUser',
    'smtpFromName',
    'smtpFromEmail',
    'smtpReplyTo',
    'emailAutoOrderConfirmation',
    'emailAutoStatusUpdates',
    'pbxEnabled',
    'pbxProvider',
    'pbxWssUrl',
    'pbxSipDomain',
    'pbxExtension',
    'pbxAuthUser',
    'pbxDisplayName',
    'pbxStunServer',
    'pbxTurnServer',
    'pbxTurnUsername',
    'aiChatEnabled',
    'aiStrictBoundaryMode',
    'aiPrimaryProvider',
    'aiGeminiModel',
    'aiFunnelGeminiModel',
    'aiFunnelFallbackModels',
    'aiGroqModel',
    'aiSystemPrompt',
    'aiTrainingEntries',
    'quickReplies',
  ];
  directFields.forEach((f) => {
    if (patch[f] !== undefined) next[f] = patch[f];
  });

  if (patch.automatedTemplates && typeof patch.automatedTemplates === 'object') {
    const updatedTemplates = { ...next.automatedTemplates };
    Object.keys(DEFAULT_AUTOMATED_TEMPLATES).forEach((k) => {
      if (patch.automatedTemplates[k]) {
        updatedTemplates[k] = {
          ...DEFAULT_AUTOMATED_TEMPLATES[k],
          ...(updatedTemplates[k] || {}),
          ...patch.automatedTemplates[k],
        };
      }
    });
    next.automatedTemplates = updatedTemplates;
  }

  if (patch.whatsappAccessToken && !String(patch.whatsappAccessToken).includes('••••')) {
    next.whatsappAccessToken = String(patch.whatsappAccessToken).trim();
  }
  if (patch.messengerAccessToken && !String(patch.messengerAccessToken).includes('••••')) {
    next.messengerAccessToken = String(patch.messengerAccessToken).trim();
  }
  if (patch.smsApiKey && !String(patch.smsApiKey).includes('••••')) {
    next.smsApiKey = String(patch.smsApiKey).trim();
  }
  if (patch.smsApiSecret && !String(patch.smsApiSecret).includes('••••')) {
    next.smsApiSecret = String(patch.smsApiSecret).trim();
  }
  if (patch.smtpPass && !String(patch.smtpPass).includes('••••')) {
    next.smtpPass = String(patch.smtpPass).trim();
  }
  if (patch.pbxPassword && !String(patch.pbxPassword).includes('••••')) {
    next.pbxPassword = String(patch.pbxPassword).trim();
  }
  if (patch.pbxTurnPassword && !String(patch.pbxTurnPassword).includes('••••')) {
    next.pbxTurnPassword = String(patch.pbxTurnPassword).trim();
  }

  const mergeKeyList = (incoming, existingList = [], prefix = 'key') => {
    if (!Array.isArray(incoming)) return existingList;
    const existingById = new Map(
      (Array.isArray(existingList) ? existingList : []).map((item) => [item.id, item])
    );
    return incoming
      .map((item, idx) => {
        const id = String(item?.id || `${prefix}_${Date.now()}_${idx}`).trim();
        const label = String(item?.label || `${prefix.toUpperCase()} Key ${idx + 1}`).trim();
        const rawInput = String(item?.key || '').trim();
        const prev = existingById.get(id);
        const resolvedKey =
          rawInput && !rawInput.includes('••••') ? rawInput : prev?.key || '';
        if (!resolvedKey) return null;
        return {
          id,
          label,
          key: resolvedKey,
          enabled: item?.enabled !== false,
          dailyLimit:
            Number(item?.dailyLimit) > 0
              ? Math.round(Number(item.dailyLimit))
              : Number(prev?.dailyLimit) > 0
              ? Math.round(Number(prev.dailyLimit))
              : prefix === 'groq'
              ? 14400
              : 250,
        };
      })
      .filter(Boolean);
  };

  if (patch.aiGeminiKeys !== undefined) {
    next.aiGeminiKeys = mergeKeyList(patch.aiGeminiKeys, current.aiGeminiKeys, 'gem');
  }
  if (patch.aiGroqKeys !== undefined) {
    next.aiGroqKeys = mergeKeyList(patch.aiGroqKeys, current.aiGroqKeys, 'groq');
  }

  await StoreConfig.findOneAndUpdate(
    { key: 'default' },
    { $set: { omnichannelConfig: next }, $setOnInsert: { key: 'default' } },
    { upsert: true, returnDocument: 'after' }
  );

  return getOmnichannelConfig({ includeSecrets: false });
}

async function resolveCustomerKey(channel, externalId) {
  if (channel === 'WHATSAPP') {
    const norm = normalizePhoneDigits(externalId);
    if (norm) {
      const candidateKey = `phone:${norm}`;
      const existing = await getCustomer360(candidateKey);
      if (existing) return { customerKey: candidateKey, phone: norm };
      const profile = await CustomerProfile.findOne({ whatsappWaId: externalId }).lean();
      if (profile) return { customerKey: profile.customerKey, phone: norm };
      return { customerKey: candidateKey, phone: norm };
    }
  }

  if (channel === 'MESSENGER') {
    const profile = await CustomerProfile.findOne({ messengerPsid: externalId }).lean();
    if (profile) return { customerKey: profile.customerKey, phone: profile.phone || '' };
  }

  return { customerKey: '', phone: '' };
}

export async function ingestInboundMessage({
  channel,
  externalId,
  contactName = '',
  text = '',
  mediaUrl = '',
  externalMessageId = '',
  messageType = 'TEXT',
}) {
  const cleanExternalId = String(externalId || '').trim();
  if (!cleanExternalId) return null;

  const { customerKey, phone } = await resolveCustomerKey(channel, cleanExternalId);
  const now = new Date();
  const preview = text || (mediaUrl ? '[Media attachment]' : '[Message]');

  const existingConv = await CrmConversation.findOne({ channel, externalId: cleanExternalId });

  let conversation;
  if (existingConv) {
    existingConv.lastMessageText = preview.slice(0, 200);
    existingConv.lastMessageAt = now;
    existingConv.lastInboundAt = now;
    existingConv.unreadCount = Number(existingConv.unreadCount || 0) + 1;
    existingConv.status = 'OPEN';
    if (contactName && (!existingConv.contactName || existingConv.contactName === 'Customer')) {
      existingConv.contactName = contactName;
    }
    if (customerKey && !existingConv.customerKey) {
      existingConv.customerKey = customerKey;
    }
    if (phone && !existingConv.contactPhone) {
      existingConv.contactPhone = phone;
    }
    await existingConv.save();
    conversation = existingConv.toObject();
  } else {
    const created = await CrmConversation.create({
      channel,
      externalId: cleanExternalId,
      customerKey,
      contactName: contactName || (phone ? phone : `${channel} User`),
      contactPhone: phone,
      lastMessageText: preview.slice(0, 200),
      lastMessageAt: now,
      lastInboundAt: now,
      unreadCount: 1,
      status: 'OPEN',
    });
    conversation = created.toObject();
  }

  const message = (
    await CrmMessage.create({
      conversationId: conversation._id,
      channel,
      direction: 'INBOUND',
      messageType,
      text: String(text || '').trim(),
      mediaUrl: String(mediaUrl || '').trim(),
      externalMessageId: String(externalMessageId || ''),
      status: 'RECEIVED',
      senderName: conversation.contactName,
    })
  ).toObject();

  publishInboxEvent({ type: 'message:new', conversation, message });
  return { conversation, message };
}

export async function sendOutboundMessage({ conversationId, text, mediaUrl = '', sender }) {
  const conv = await CrmConversation.findById(conversationId);
  if (!conv) {
    throw new ApiError(404, 'Conversation not found');
  }
  const cleanText = String(text || '').trim();
  const cleanMedia = String(mediaUrl || '').trim();
  if (!cleanText && !cleanMedia) {
    throw new ApiError(400, 'Message text or media is required');
  }

  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  let deliveryStatus = 'SIMULATED';
  let externalMessageId = `sim_${Date.now()}`;
  let errorMessage = '';

  if (conv.channel === 'WHATSAPP' && cfg.whatsappEnabled && cfg.whatsappPhoneNumberId && cfg.whatsappAccessToken) {
    try {
      const toDigits = String(conv.externalId).replace(/\D/g, '');
      const waTo = toDigits.startsWith('88') ? toDigits : toDigits.startsWith('01') ? `88${toDigits}` : toDigits;
      const bodyPayload = cleanMedia
        ? {
            messaging_product: 'whatsapp',
            to: waTo,
            type: 'image',
            image: { link: cleanMedia, caption: cleanText || undefined },
          }
        : {
            messaging_product: 'whatsapp',
            to: waTo,
            type: 'text',
            text: { body: cleanText },
          };

      const resp = await fetch(
        `https://graph.facebook.com/v21.0/${cfg.whatsappPhoneNumberId}/messages`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${cfg.whatsappAccessToken}`,
          },
          body: JSON.stringify(bodyPayload),
        }
      );
      const data = await resp.json();
      if (!resp.ok) {
        deliveryStatus = 'FAILED';
        errorMessage = data?.error?.message || `WhatsApp API error (${resp.status})`;
      } else {
        deliveryStatus = 'SENT';
        externalMessageId = data?.messages?.[0]?.id || externalMessageId;
      }
    } catch (err) {
      deliveryStatus = 'FAILED';
      errorMessage = err.message || 'Network error calling WhatsApp API';
    }
  } else if (conv.channel === 'MESSENGER' && cfg.messengerEnabled && cfg.messengerAccessToken) {
    try {
      const bodyPayload = {
        recipient: { id: conv.externalId },
        messaging_type: 'RESPONSE',
        message: cleanMedia
          ? { attachment: { type: 'image', payload: { url: cleanMedia, is_reusable: true } } }
          : { text: cleanText },
      };

      const resp = await fetch(
        `https://graph.facebook.com/v21.0/me/messages?access_token=${encodeURIComponent(cfg.messengerAccessToken)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(bodyPayload),
        }
      );
      const data = await resp.json();
      if (!resp.ok) {
        deliveryStatus = 'FAILED';
        errorMessage = data?.error?.message || `Messenger API error (${resp.status})`;
      } else {
        deliveryStatus = 'SENT';
        externalMessageId = data?.message_id || externalMessageId;
      }
    } catch (err) {
      deliveryStatus = 'FAILED';
      errorMessage = err.message || 'Network error calling Messenger API';
    }
  } else if (conv.channel === 'SMS' && cfg.smsEnabled) {
    const resSms = await sendSmsViaGateway(cfg, {
      to: conv.contactPhone || conv.externalId,
      message: cleanText,
    });
    deliveryStatus = resSms.status;
    externalMessageId = resSms.externalMessageId || externalMessageId;
    errorMessage = resSms.errorMessage || '';
  } else if (conv.channel === 'EMAIL' && cfg.emailEnabled) {
    const resMail = await sendEmailViaSmtp(cfg, {
      to: conv.contactEmail || conv.externalId,
      subject: `Message from ${cfg.smtpFromName || 'Store'}`,
      text: cleanText,
      storeName: cfg.smtpFromName || 'Maison Rose',
    });
    deliveryStatus = resMail.status;
    externalMessageId = resMail.externalMessageId || externalMessageId;
    errorMessage = resMail.errorMessage || '';
  } else if (conv.channel === 'WEBCHAT') {
    deliveryStatus = 'SENT';
    externalMessageId = `webchat_${Date.now()}`;
  }

  const now = new Date();
  conv.lastMessageText = (cleanText || '[Media attachment]').slice(0, 200);
  conv.lastMessageAt = now;
  conv.unreadCount = 0;
  await conv.save();

  const message = (
    await CrmMessage.create({
      conversationId: conv._id,
      channel: conv.channel,
      direction: 'OUTBOUND',
      messageType: cleanMedia ? 'IMAGE' : 'TEXT',
      text: cleanText,
      mediaUrl: cleanMedia,
      externalMessageId,
      status: deliveryStatus,
      errorMessage,
      senderName: sender?.name || 'Staff',
      senderId: sender?._id || null,
    })
  ).toObject();

  const conversation = conv.toObject();
  publishInboxEvent({ type: 'message:new', conversation, message });

  if (deliveryStatus === 'FAILED') {
    throw new ApiError(502, `Message saved locally, but Meta API rejected delivery: ${errorMessage}`);
  }

  return { conversation, message };
}

export async function linkConversationToCustomer(conversationId, customerKey) {
  const conv = await CrmConversation.findById(conversationId);
  if (!conv) throw new ApiError(404, 'Conversation not found');

  const details = await getCustomer360(customerKey);
  if (!details) throw new ApiError(404, 'Target customer profile not found');

  conv.customerKey = customerKey;
  if (details.customer.phone && !conv.contactPhone) {
    conv.contactPhone = details.customer.phone;
  }
  if (details.customer.name) {
    conv.contactName = details.customer.name;
  }
  await conv.save();

  const profilePatch =
    conv.channel === 'MESSENGER'
      ? { messengerPsid: conv.externalId }
      : { whatsappWaId: conv.externalId };

  await CustomerProfile.findOneAndUpdate(
    { customerKey },
    {
      $set: profilePatch,
      $setOnInsert: {
        customerKey,
        userId: details.customer.userId || null,
        phone: details.customer.phone || '',
        email: details.customer.email || '',
      },
    },
    { upsert: true }
  );

  return { conversation: conv.toObject(), customer360: details };
}

export function renderOrderTemplate(templateBody = '', order = {}, storeName = 'Maison Rose') {
  const itemsSummary = (order.items || [])
    .map((i) => `${i.titleSnapshot || 'Item'} x${i.quantity || 1}`)
    .join(', ');

  const vars = {
    customerName: order.shippingAddress?.fullName || 'Customer',
    customerPhone: order.shippingAddress?.phone || '',
    orderNumber: order.orderNumber || '',
    orderStatus: order.orderStatus || '',
    totalAmount: String(order.totalAmount ?? 0),
    subtotal: String(order.subtotal ?? 0),
    shippingFee: String(order.shippingFee ?? 0),
    itemsSummary: itemsSummary || 'Your items',
    paymentMethod: order.paymentMethod || 'COD',
    city: order.shippingAddress?.city || '',
    courierName: order.tracking?.courierName || 'Courier',
    trackingNumber: order.tracking?.trackingNumber || 'Pending',
    trackingUrl: order.tracking?.trackingUrl || '',
    storeName,
  };

  return String(templateBody || '').replace(/\{\{(\w+)\}\}/g, (_m, key) =>
    vars[key] !== undefined ? vars[key] : ''
  );
}

export async function dispatchAutomatedOrderWhatsApp(order, eventKey = 'ORDER_PLACED') {
  try {
    if (!order?._id) return { skipped: true, reason: 'no_order' };
    const cfg = await getOmnichannelConfig({ includeSecrets: true });

    const triggerEnabled =
      eventKey === 'ORDER_PLACED' ? cfg.autoOrderConfirmation : cfg.autoStatusUpdates;
    if (!triggerEnabled) {
      return { skipped: true, reason: 'trigger_disabled' };
    }

    const tpl = cfg.automatedTemplates?.[eventKey];
    if (!tpl || !tpl.enabled || !String(tpl.body || '').trim()) {
      return { skipped: true, reason: 'template_disabled' };
    }

    const normPhone = normalizePhoneDigits(order.shippingAddress?.phone || '');
    if (!normPhone) {
      return { skipped: true, reason: 'no_phone' };
    }

    const storeDoc = await StoreConfig.findOne({ key: 'default' })
      .select('generalSettings.storeName')
      .lean();
    const storeName = storeDoc?.generalSettings?.storeName || 'Maison Rose';
    const renderedText = renderOrderTemplate(tpl.body, order, storeName).trim();

    let deliveryStatus = 'SIMULATED';
    let externalMessageId = `auto_${Date.now()}`;
    let errorMessage = '';

    if (cfg.whatsappEnabled && cfg.whatsappPhoneNumberId && cfg.whatsappAccessToken) {
      try {
        const waTo = normPhone.startsWith('88')
          ? normPhone
          : normPhone.startsWith('01')
            ? `88${normPhone}`
            : normPhone;

        const useMetaTemplate = Boolean(String(tpl.metaTemplateName || '').trim());
        const itemsSummary = (order.items || [])
          .map((i) => `${i.titleSnapshot || 'Item'} x${i.quantity || 1}`)
          .join(', ')
          .slice(0, 120);

        const bodyPayload = useMetaTemplate
          ? {
              messaging_product: 'whatsapp',
              to: waTo,
              type: 'template',
              template: {
                name: tpl.metaTemplateName.trim(),
                language: { code: tpl.metaLanguage || 'en' },
                components: [
                  {
                    type: 'body',
                    parameters: [
                      { type: 'text', text: order.shippingAddress?.fullName || 'Customer' },
                      { type: 'text', text: order.orderNumber || '' },
                      { type: 'text', text: String(order.totalAmount ?? 0) },
                      { type: 'text', text: itemsSummary || 'Items' },
                    ],
                  },
                ],
              },
            }
          : {
              messaging_product: 'whatsapp',
              to: waTo,
              type: 'text',
              text: { body: renderedText },
            };

        const resp = await fetch(
          `https://graph.facebook.com/v21.0/${cfg.whatsappPhoneNumberId}/messages`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${cfg.whatsappAccessToken}`,
            },
            body: JSON.stringify(bodyPayload),
          }
        );
        const data = await resp.json();
        if (!resp.ok) {
          deliveryStatus = 'FAILED';
          const code = data?.error?.code;
          errorMessage =
            code === 131026 || code === 131030
              ? 'WhatsApp is not active on this phone number'
              : data?.error?.message || `WhatsApp API error (${resp.status})`;
        } else {
          deliveryStatus = 'SENT';
          externalMessageId = data?.messages?.[0]?.id || externalMessageId;
        }
      } catch (err) {
        deliveryStatus = 'FAILED';
        errorMessage = err.message || 'Network error calling WhatsApp API';
      }
    }

    const now = new Date();
    const customerKey = `phone:${normPhone}`;
    const contactName = order.shippingAddress?.fullName || normPhone;

    let conv = await CrmConversation.findOne({ channel: 'WHATSAPP', externalId: normPhone });
    if (conv) {
      conv.lastMessageText = renderedText.slice(0, 200);
      conv.lastMessageAt = now;
      if (!conv.customerKey) conv.customerKey = customerKey;
      if (!conv.contactPhone) conv.contactPhone = normPhone;
      await conv.save();
    } else {
      conv = await CrmConversation.create({
        channel: 'WHATSAPP',
        externalId: normPhone,
        customerKey,
        contactName,
        contactPhone: normPhone,
        lastMessageText: renderedText.slice(0, 200),
        lastMessageAt: now,
        unreadCount: 0,
        status: 'OPEN',
      });
    }

    const message = (
      await CrmMessage.create({
        conversationId: conv._id,
        channel: 'WHATSAPP',
        direction: 'OUTBOUND',
        messageType: tpl.metaTemplateName ? 'TEMPLATE' : 'TEXT',
        text: renderedText,
        externalMessageId,
        status: deliveryStatus,
        errorMessage,
        senderName: 'Auto WhatsApp Bot',
      })
    ).toObject();

    const conversation = conv.toObject();
    publishInboxEvent({ type: 'message:new', conversation, message });
    return { conversation, message, status: deliveryStatus };
  } catch {
    return { skipped: true, reason: 'unexpected_error' };
  }
}

function formatBdPhoneForSms(rawPhone = '') {
  const digits = normalizePhoneDigits(rawPhone);
  if (!digits) return '';
  if (digits.startsWith('8801')) return digits;
  if (digits.startsWith('01')) return `88${digits}`;
  return digits;
}

export async function sendSmsViaGateway(cfg, { to, message }) {
  const formattedTo = formatBdPhoneForSms(to);
  if (!formattedTo) {
    return { status: 'FAILED', errorMessage: 'Invalid recipient phone number', externalMessageId: '' };
  }

  const provider = String(cfg.smsProvider || 'bulksmsbd').toLowerCase();
  const apiKey = String(cfg.smsApiKey || '').trim();
  const apiSecret = String(cfg.smsApiSecret || '').trim();
  const senderId = String(cfg.smsSenderId || '').trim();
  const text = String(message || '').trim();

  if (!apiKey && provider !== 'custom') {
    return { status: 'FAILED', errorMessage: 'SMS API key / token is missing', externalMessageId: '' };
  }

  try {
    if (provider === 'bulksmsbd') {
      const resp = await fetch('https://bulksmsbd.net/api/smsapi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_key: apiKey,
          senderid: senderId,
          number: formattedTo,
          message: text,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && (data?.response_code === 202 || String(data?.response_code) === '202' || data?.success_message)) {
        return { status: 'SENT', errorMessage: '', externalMessageId: `bulksms_${Date.now()}` };
      }
      return {
        status: 'FAILED',
        errorMessage: data?.error_message || data?.message || `BulkSMSBD error (${resp.status})`,
        externalMessageId: '',
      };
    }

    if (provider === 'sslwireless') {
      const csmsId = `mr_${Date.now()}`;
      const resp = await fetch('https://smsplus.sslwireless.com/api/v3/send-sms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api_token: apiKey,
          sid: senderId,
          msisdn: formattedTo,
          sms: text,
          csms_id: csmsId,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && (data?.status === 'SUCCESS' || data?.status_code === 200)) {
        return {
          status: 'SENT',
          errorMessage: '',
          externalMessageId: data?.smsinfo?.[0]?.reference_id || csmsId,
        };
      }
      return {
        status: 'FAILED',
        errorMessage: data?.error_message || data?.status_message || `SSL Wireless error (${resp.status})`,
        externalMessageId: '',
      };
    }

    if (provider === 'greenweb') {
      const params = new URLSearchParams({ token: apiKey, to: formattedTo, message: text });
      const resp = await fetch('https://api.bdbulksms.net/api.php?json', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: params.toString(),
      });
      const data = await resp.json().catch(() => []);
      const first = Array.isArray(data) ? data[0] : data;
      if (resp.ok && (first?.status === 'SENT' || String(first?.status || '').toUpperCase() === 'OK')) {
        return { status: 'SENT', errorMessage: '', externalMessageId: `greenweb_${Date.now()}` };
      }
      return {
        status: 'FAILED',
        errorMessage: first?.statusmsg || `GreenWeb error (${resp.status})`,
        externalMessageId: '',
      };
    }

    if (provider === 'twilio') {
      const twilioTo = formattedTo.startsWith('+') ? formattedTo : `+${formattedTo}`;
      const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString('base64');
      const params = new URLSearchParams({ From: senderId, To: twilioTo, Body: text });
      const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(apiKey)}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });
      const data = await resp.json().catch(() => ({}));
      if (resp.ok && data?.sid) {
        return { status: 'SENT', errorMessage: '', externalMessageId: data.sid };
      }
      return {
        status: 'FAILED',
        errorMessage: data?.message || `Twilio error (${resp.status})`,
        externalMessageId: '',
      };
    }

    if (provider === 'custom') {
      const rawUrl = String(cfg.smsCustomUrl || '').trim();
      if (!rawUrl) {
        return { status: 'FAILED', errorMessage: 'Custom SMS Gateway URL is required', externalMessageId: '' };
      }
      const method = String(cfg.smsCustomMethod || 'POST').toUpperCase();
      if (method === 'GET') {
        const url = rawUrl
          .replace(/\{\{to\}\}/g, encodeURIComponent(formattedTo))
          .replace(/\{\{message\}\}/g, encodeURIComponent(text))
          .replace(/\{\{senderId\}\}/g, encodeURIComponent(senderId))
          .replace(/\{\{apiKey\}\}/g, encodeURIComponent(apiKey))
          .replace(/\{\{apiSecret\}\}/g, encodeURIComponent(apiSecret));
        const resp = await fetch(url);
        if (resp.ok) {
          return { status: 'SENT', errorMessage: '', externalMessageId: `custom_${Date.now()}` };
        }
        return { status: 'FAILED', errorMessage: `Custom SMS GET failed (${resp.status})`, externalMessageId: '' };
      }

      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      const resp = await fetch(rawUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ to: formattedTo, message: text, senderId, apiKey, apiSecret }),
      });
      if (resp.ok) {
        return { status: 'SENT', errorMessage: '', externalMessageId: `custom_${Date.now()}` };
      }
      return { status: 'FAILED', errorMessage: `Custom SMS POST failed (${resp.status})`, externalMessageId: '' };
    }

    return { status: 'FAILED', errorMessage: `Unsupported SMS provider: ${provider}`, externalMessageId: '' };
  } catch (err) {
    return { status: 'FAILED', errorMessage: err.message || 'SMS gateway network error', externalMessageId: '' };
  }
}

function wrapEmailHtml(subject, text, storeName) {
  const escaped = String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\n/g, '<br />');
  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#f8f5f4; padding:24px;">
      <div style="max-width:560px; margin:0 auto; background:#ffffff; border-radius:16px; border:1px solid #eadfe0; overflow:hidden;">
        <div style="background:#2b1e21; color:#ffffff; padding:18px 24px;">
          <div style="font-size:12px; letter-spacing:0.12em; text-transform:uppercase; color:#e6b8be;">${storeName}</div>
          <div style="font-size:16px; font-weight:700; margin-top:4px;">${subject}</div>
        </div>
        <div style="padding:24px; color:#2b1e21; font-size:14px; line-height:1.65;">${escaped}</div>
        <div style="padding:14px 24px; background:#faf6f6; border-top:1px solid #f0e6e7; font-size:11px; color:#8a7276;">
          Sent automatically by ${storeName}
        </div>
      </div>
    </div>
  `;
}

export async function sendEmailViaSmtp(cfg, { to, subject, text, storeName = 'Maison Rose' }) {
  const cleanTo = String(to || '').trim();
  if (!cleanTo || !cleanTo.includes('@')) {
    return { status: 'FAILED', errorMessage: 'Invalid recipient email address', externalMessageId: '' };
  }
  if (!cfg.smtpHost) {
    return { status: 'FAILED', errorMessage: 'SMTP host is not configured', externalMessageId: '' };
  }

  try {
    const transporter = nodemailer.createTransport({
      host: String(cfg.smtpHost).trim(),
      port: Number(cfg.smtpPort || 587),
      secure: Boolean(cfg.smtpSecure),
      auth: cfg.smtpUser ? { user: String(cfg.smtpUser).trim(), pass: String(cfg.smtpPass || '') } : undefined,
      connectionTimeout: 12000,
      greetingTimeout: 10000,
    });

    const fromEmail = String(cfg.smtpFromEmail || cfg.smtpUser || '').trim();
    const fromName = String(cfg.smtpFromName || storeName).trim();
    const info = await transporter.sendMail({
      from: fromName ? `"${fromName}" <${fromEmail}>` : fromEmail,
      to: cleanTo,
      replyTo: cfg.smtpReplyTo ? String(cfg.smtpReplyTo).trim() : undefined,
      subject: String(subject || `Update from ${storeName}`).trim(),
      text: String(text || '').trim(),
      html: wrapEmailHtml(subject || storeName, text, fromName || storeName),
    });

    return {
      status: 'SENT',
      errorMessage: '',
      externalMessageId: info?.messageId || `mail_${Date.now()}`,
    };
  } catch (err) {
    return {
      status: 'FAILED',
      errorMessage: err.message || 'SMTP delivery failed',
      externalMessageId: '',
    };
  }
}

async function recordAutomatedChannelLog({
  channel,
  externalId,
  customerKey,
  contactName,
  contactPhone = '',
  contactEmail = '',
  text,
  subject = '',
  deliveryStatus,
  externalMessageId,
  errorMessage = '',
  senderName,
}) {
  const now = new Date();
  let conv = await CrmConversation.findOne({ channel, externalId });
  if (conv) {
    conv.lastMessageText = text.slice(0, 200);
    conv.lastMessageAt = now;
    if (!conv.customerKey && customerKey) conv.customerKey = customerKey;
    if (!conv.contactPhone && contactPhone) conv.contactPhone = contactPhone;
    if (!conv.contactEmail && contactEmail) conv.contactEmail = contactEmail;
    await conv.save();
  } else {
    conv = await CrmConversation.create({
      channel,
      externalId,
      customerKey,
      contactName,
      contactPhone,
      contactEmail,
      lastMessageText: text.slice(0, 200),
      lastMessageAt: now,
      unreadCount: 0,
      status: 'OPEN',
    });
  }

  const message = (
    await CrmMessage.create({
      conversationId: conv._id,
      channel,
      direction: 'OUTBOUND',
      messageType: 'TEMPLATE',
      text,
      subject,
      externalMessageId,
      status: deliveryStatus,
      errorMessage,
      senderName,
    })
  ).toObject();

  const conversation = conv.toObject();
  publishInboxEvent({ type: 'message:new', conversation, message });
  return { conversation, message, status: deliveryStatus };
}

export async function dispatchAdminOrderSmsAlert(order) {
  try {
    if (!order?._id) return { skipped: true, reason: 'no_order' };
    const cfg = await getOmnichannelConfig({ includeSecrets: true });
    if (!cfg.smsEnabled || !cfg.smsAdminAlertEnabled) {
      return { skipped: true, reason: 'admin_sms_disabled' };
    }
    const rawPhones = String(cfg.smsAdminAlertPhones || '')
      .split(/[\s,;]+/)
      .map((p) => normalizePhoneDigits(p))
      .filter((p) => p.length >= 10);
    const uniquePhones = [...new Set(rawPhones)];
    if (!uniquePhones.length) return { skipped: true, reason: 'no_admin_phones' };

    const storeDoc = await StoreConfig.findOne({ key: 'default' })
      .select('generalSettings.storeName')
      .lean();
    const storeName = storeDoc?.generalSettings?.storeName || 'Maison Rose';
    const tplBody =
      String(cfg.smsAdminAlertTemplate || '').trim() ||
      DEFAULT_OMNICHANNEL_CONFIG.smsAdminAlertTemplate;
    const renderedText = renderOrderTemplate(tplBody, order, storeName).trim();

    const results = await Promise.allSettled(
      uniquePhones.map(async (phone) => {
        const resSms = await sendSmsViaGateway(cfg, { to: phone, message: renderedText });
        return recordAutomatedChannelLog({
          channel: 'SMS',
          externalId: phone,
          customerKey: `admin:${phone}`,
          contactName: `Admin Alert (${order.orderNumber})`,
          contactPhone: phone,
          text: renderedText,
          deliveryStatus: resSms.status,
          externalMessageId: resSms.externalMessageId || `sms_admin_${Date.now()}`,
          errorMessage: resSms.errorMessage || '',
          senderName: 'Admin SMS Alert',
        });
      })
    );
    return { ok: true, count: results.length };
  } catch {
    return { skipped: true, reason: 'unexpected_error' };
  }
}

export async function dispatchAutomatedOrderSms(order, eventKey = 'ORDER_PLACED') {
  try {
    if (!order?._id) return { skipped: true, reason: 'no_order' };
    const cfg = await getOmnichannelConfig({ includeSecrets: true });
    if (!cfg.smsEnabled) return { skipped: true, reason: 'sms_disabled' };

    const perStatus = cfg.smsStatusToggles && typeof cfg.smsStatusToggles === 'object'
      ? cfg.smsStatusToggles[eventKey]
      : undefined;
    const triggerEnabled =
      perStatus !== undefined
        ? Boolean(perStatus)
        : eventKey === 'ORDER_PLACED'
        ? cfg.smsAutoOrderConfirmation
        : cfg.smsAutoStatusUpdates;
    if (!triggerEnabled) return { skipped: true, reason: 'trigger_disabled' };

    const tpl = cfg.automatedTemplates?.[eventKey];
    if (!tpl || !tpl.enabled || !String(tpl.smsBody || '').trim()) {
      return { skipped: true, reason: 'template_disabled' };
    }

    const normPhone = normalizePhoneDigits(order.shippingAddress?.phone || '');
    if (!normPhone) return { skipped: true, reason: 'no_phone' };

    const storeDoc = await StoreConfig.findOne({ key: 'default' })
      .select('generalSettings.storeName')
      .lean();
    const storeName = storeDoc?.generalSettings?.storeName || 'Maison Rose';
    const renderedText = renderOrderTemplate(tpl.smsBody, order, storeName).trim();

    const resSms = await sendSmsViaGateway(cfg, { to: normPhone, message: renderedText });
    return recordAutomatedChannelLog({
      channel: 'SMS',
      externalId: normPhone,
      customerKey: `phone:${normPhone}`,
      contactName: order.shippingAddress?.fullName || normPhone,
      contactPhone: normPhone,
      text: renderedText,
      deliveryStatus: resSms.status,
      externalMessageId: resSms.externalMessageId || `sms_${Date.now()}`,
      errorMessage: resSms.errorMessage || '',
      senderName: 'Auto SMS Gateway',
    });
  } catch {
    return { skipped: true, reason: 'unexpected_error' };
  }
}

export async function dispatchAutomatedOrderEmail(order, eventKey = 'ORDER_PLACED') {
  try {
    if (!order?._id) return { skipped: true, reason: 'no_order' };
    const cfg = await getOmnichannelConfig({ includeSecrets: true });
    if (!cfg.emailEnabled) return { skipped: true, reason: 'email_disabled' };

    const triggerEnabled =
      eventKey === 'ORDER_PLACED' ? cfg.emailAutoOrderConfirmation : cfg.emailAutoStatusUpdates;
    if (!triggerEnabled) return { skipped: true, reason: 'trigger_disabled' };

    const tpl = cfg.automatedTemplates?.[eventKey];
    if (!tpl || !tpl.enabled || !String(tpl.emailBody || '').trim()) {
      return { skipped: true, reason: 'template_disabled' };
    }

    const recipientEmail = String(order.shippingAddress?.email || order.user?.email || '').trim().toLowerCase();
    if (!recipientEmail || !recipientEmail.includes('@')) {
      return { skipped: true, reason: 'no_email' };
    }

    const storeDoc = await StoreConfig.findOne({ key: 'default' })
      .select('generalSettings.storeName')
      .lean();
    const storeName = storeDoc?.generalSettings?.storeName || 'Maison Rose';
    const renderedSubject = renderOrderTemplate(
      tpl.emailSubject || `Order ${order.orderNumber} - ${storeName}`,
      order,
      storeName
    ).trim();
    const renderedBody = renderOrderTemplate(tpl.emailBody, order, storeName).trim();

    const normPhone = normalizePhoneDigits(order.shippingAddress?.phone || '');
    const customerKey = normPhone ? `phone:${normPhone}` : `email:${recipientEmail}`;

    const resMail = await sendEmailViaSmtp(cfg, {
      to: recipientEmail,
      subject: renderedSubject,
      text: renderedBody,
      storeName,
    });

    return recordAutomatedChannelLog({
      channel: 'EMAIL',
      externalId: recipientEmail,
      customerKey,
      contactName: order.shippingAddress?.fullName || recipientEmail,
      contactPhone: normPhone,
      contactEmail: recipientEmail,
      subject: renderedSubject,
      text: renderedBody,
      deliveryStatus: resMail.status,
      externalMessageId: resMail.externalMessageId || `mail_${Date.now()}`,
      errorMessage: resMail.errorMessage || '',
      senderName: 'Auto Mail Server',
    });
  } catch {
    return { skipped: true, reason: 'unexpected_error' };
  }
}

export async function sendTestSms({ to, message }) {
  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  return sendSmsViaGateway(cfg, {
    to,
    message: message || 'Test SMS from Maison Rose Admin Settings.',
  });
}

export async function sendTestEmail({ to, subject, text }) {
  const cfg = await getOmnichannelConfig({ includeSecrets: true });
  const storeDoc = await StoreConfig.findOne({ key: 'default' })
    .select('generalSettings.storeName')
    .lean();
  const storeName = storeDoc?.generalSettings?.storeName || 'Maison Rose';
  return sendEmailViaSmtp(cfg, {
    to,
    subject: subject || `SMTP Test Email - ${storeName}`,
    text: text || `Hello! This is a test email from ${storeName} Mail Server configuration.`,
    storeName,
  });
}

export async function dispatchAutomatedOrderNotifications(order, eventKey = 'ORDER_PLACED') {
  const tasks = [
    dispatchAutomatedOrderWhatsApp(order, eventKey),
    dispatchAutomatedOrderSms(order, eventKey),
    dispatchAutomatedOrderEmail(order, eventKey),
  ];
  if (eventKey === 'ORDER_PLACED') {
    tasks.push(dispatchAdminOrderSmsAlert(order));
  }
  return Promise.allSettled(tasks);
}
