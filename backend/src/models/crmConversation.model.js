import mongoose from 'mongoose';

const crmConversationSchema = new mongoose.Schema(
  {
    channel: {
      type: String,
      enum: ['WHATSAPP', 'MESSENGER', 'SMS', 'EMAIL', 'WEBCHAT'],
      required: true,
      index: true,
    },
    externalId: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    customerKey: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    contactName: {
      type: String,
      trim: true,
      default: 'Customer',
    },
    contactPhone: {
      type: String,
      trim: true,
      default: '',
    },
    contactEmail: {
      type: String,
      trim: true,
      default: '',
    },
    lastMessageText: {
      type: String,
      trim: true,
      default: '',
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    lastInboundAt: {
      type: Date,
      default: null,
    },
    unreadCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['OPEN', 'RESOLVED'],
      default: 'OPEN',
      index: true,
    },
    assignedTo: {
      userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
      name: { type: String, trim: true, default: '' },
    },
  },
  { timestamps: true }
);

crmConversationSchema.index({ channel: 1, externalId: 1 }, { unique: true });

export const CrmConversation = mongoose.model('CrmConversation', crmConversationSchema);
