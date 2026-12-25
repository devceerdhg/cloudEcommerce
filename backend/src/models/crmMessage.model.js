import mongoose from 'mongoose';

const crmMessageSchema = new mongoose.Schema(
  {
    conversationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CrmConversation',
      required: true,
      index: true,
    },
    channel: {
      type: String,
      enum: ['WHATSAPP', 'MESSENGER', 'WEBCHAT'],
      required: true,
    },
    direction: {
      type: String,
      enum: ['INBOUND', 'OUTBOUND'],
      required: true,
    },
    messageType: {
      type: String,
      enum: ['TEXT', 'IMAGE', 'TEMPLATE', 'ORDER_CARD'],
      default: 'TEXT',
    },
    text: {
      type: String,
      trim: true,
      default: '',
    },
    subject: {
      type: String,
      trim: true,
      default: '',
    },
    mediaUrl: {
      type: String,
      trim: true,
      default: '',
    },
    externalMessageId: {
      type: String,
      trim: true,
      default: '',
    },
    status: {
      type: String,
      enum: ['RECEIVED', 'SENT', 'DELIVERED', 'FAILED', 'SIMULATED'],
      default: 'RECEIVED',
    },
    errorMessage: {
      type: String,
      trim: true,
      default: '',
    },
    senderName: {
      type: String,
      trim: true,
      default: '',
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    suggestedProducts: {
      type: [
        {
          _id: false,
          productId: { type: String, default: '' },
          title: { type: String, default: '' },
          slug: { type: String, default: '' },
          price: { type: Number, default: 0 },
          regularPrice: { type: Number, default: 0 },
          stock: { type: Number, default: 0 },
          isPreOrder: { type: Boolean, default: false },
          allowBackorder: { type: Boolean, default: false },
          imageUrl: { type: String, default: '' },
          url: { type: String, default: '' },
        },
      ],
      default: [],
    },
    actionButtons: {
      type: [
        {
          _id: false,
          label: { type: String, default: '' },
          url: { type: String, default: '' },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

crmMessageSchema.index({ conversationId: 1, createdAt: 1 });

export const CrmMessage = mongoose.model('CrmMessage', crmMessageSchema);
