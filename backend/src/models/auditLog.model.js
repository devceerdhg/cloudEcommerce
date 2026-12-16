import mongoose from 'mongoose';

const actorSchema = new mongoose.Schema(
  {
    id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    name: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, default: '' },
    role: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

const changeSchema = new mongoose.Schema(
  {
    field: { type: String, required: true },
    label: { type: String, default: '' },
    from: { type: mongoose.Schema.Types.Mixed, default: null },
    to: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { _id: false }
);

const auditLogSchema = new mongoose.Schema(
  {
    actor: { type: actorSchema, default: () => ({}) },
    // e.g. "order.status_changed", "product.updated", "staff.permissions_changed"
    action: { type: String, required: true, trim: true, index: true },
    category: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    entityType: { type: String, trim: true, default: '', index: true },
    entityId: { type: String, trim: true, default: '', index: true },
    entityLabel: { type: String, trim: true, default: '' },
    summary: { type: String, trim: true, maxlength: 600, default: '' },
    changes: { type: [changeSchema], default: [] },
    meta: { type: mongoose.Schema.Types.Mixed, default: undefined },
    ip: { type: String, trim: true, default: '' },
    userAgent: { type: String, trim: true, maxlength: 300, default: '' },
    // SYSTEM entries (gateway callbacks, automations) have no human actor.
    isSystem: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditLogSchema.index({ createdAt: -1 });
auditLogSchema.index({ entityType: 1, entityId: 1, createdAt: -1 });
auditLogSchema.index({ 'actor.id': 1, createdAt: -1 });
auditLogSchema.index({ category: 1, createdAt: -1 });

// Audit logs are append-only: block any in-place mutation at the ORM level.
const blockMutation = function () {
  throw new Error('Audit log entries are immutable');
};
['updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndReplace', 'replaceOne'].forEach((op) => {
  auditLogSchema.pre(op, blockMutation);
});

export const AuditLog = mongoose.model('AuditLog', auditLogSchema);
