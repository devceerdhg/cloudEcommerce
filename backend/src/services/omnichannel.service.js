import crypto from 'crypto';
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
  },
  ORDER_CONFIRMED: {
    enabled: true,
    title: 'Order Confirmed',
    metaTemplateName: '',
    metaLanguage: 'en',
    body: 'Hello {{customerName}}, your order {{orderNumber}} (৳{{totalAmount}}) is confirmed! We are packing your parcel.',
  },
  ORDER_SHIPPED: {
    enabled: true,
    title: 'Order Shipped',
    metaTemplateName: '',
    metaLanguage: 'en',
    body: 'Good news {{customerName}}! Your order {{orderNumber}} has been handed over to {{courierName}}.\nTracking: {{trackingNumber}}\n{{trackingUrl}}',
  },
  ORDER_DELIVERED: {
    enabled: true,
    title: 'Order Delivered',
    metaTemplateName: '',
    metaLanguage: 'en',
    body: 'Thank you {{customerName}}! Your order {{orderNumber}} has been delivered. Hope you love shopping with {{storeName}}!',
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
    whatsappAccessToken: maskSecret(merged.whatsappAccessToken),
    messengerAccessToken: maskSecret(merged.messengerAccessToken),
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
    orderNumber: order.orderNumber || '',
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
