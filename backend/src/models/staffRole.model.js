import mongoose from 'mongoose';
import {
  ALL_PERMISSIONS,
  ROLE_PRESETS,
  sanitizePermissions,
  sanitizePolicies,
} from '../config/permissions.js';

const rolePoliciesSchema = new mongoose.Schema(
  {
    scopes: {
      orders: {
        type: String,
        enum: ['ALL', 'ASSIGNED_ONLY', 'OWN_CREATED'],
        default: 'ALL',
      },
      abandonedCarts: {
        type: String,
        enum: ['ALL', 'ASSIGNED_ONLY'],
        default: 'ALL',
      },
      inbox: {
        type: String,
        enum: ['ALL', 'ASSIGNED_OR_UNASSIGNED'],
        default: 'ALL',
      },
      warehouses: { type: [String], default: ['ALL'] },
      orderHistoryDays: { type: Number, default: null },
    },
    masking: {
      hideProductCostAndProfit: { type: Boolean, default: false },
      maskCustomerPhoneAfterDispatch: { type: Boolean, default: false },
      hideGatewayAndApiSecrets: { type: Boolean, default: true },
      hideStaffSalaries: { type: Boolean, default: true },
    },
    limits: {
      maxManualDiscountPercent: { type: Number, default: null },
      maxManualDiscountAmount: { type: Number, default: null },
      allowFreeShippingOverride: { type: Boolean, default: true },
      maxRefundApprovalAmount: { type: Number, default: null },
      maxExpenseApprovalAmount: { type: Number, default: null },
      maxPoApprovalAmount: { type: Number, default: null },
    },
    accessRules: {
      require2FA: { type: Boolean, default: false },
      allowedIpRanges: { type: [String], default: [] },
      shiftWindow: {
        enabled: { type: Boolean, default: false },
        start: { type: String, default: '09:00' },
        end: { type: String, default: '22:00' },
      },
    },
  },
  { _id: false }
);

const staffRoleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Role name is required'],
      trim: true,
      maxlength: 60,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 240,
      default: '',
    },
    color: {
      type: String,
      enum: ['indigo', 'emerald', 'amber', 'rose', 'sky', 'purple', 'slate'],
      default: 'slate',
    },
    permissions: {
      type: [String],
      default: [],
    },
    policies: {
      type: rolePoliciesSchema,
      default: () => sanitizePolicies({}),
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    schemaVersion: {
      type: Number,
      default: 2,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

export const StaffRole = mongoose.model('StaffRole', staffRoleSchema);

/**
 * Seeds default RBAC 2.0 roles and safely migrates any legacy v1 roles
 * (expanding old 23 flat keys to their equivalent v2 granular keys)
 * without overwriting custom admin edits.
 */
export const ensureDefaultStaffRoles = async () => {
  const existing = await StaffRole.find().lean();

  if (existing.length === 0) {
    const seedDocs = Object.entries(ROLE_PRESETS).map(([slug, preset]) => ({
      name: preset.label,
      slug,
      description: preset.description,
      color: preset.color || 'slate',
      permissions: sanitizePermissions(preset.permissions),
      policies: sanitizePolicies(preset.policies),
      isDefault: true,
      schemaVersion: 2,
    }));

    try {
      await StaffRole.insertMany(seedDocs, { ordered: false });
    } catch {
      // Ignore duplicate key race if two concurrent requests seed simultaneously
    }
    return;
  }

  // Auto-migrate any v1 role documents whose permissions still contain legacy keys
  const existingSlugs = new Set(existing.map((r) => String(r.slug).toUpperCase()));
  for (const role of existing) {
    const hasLegacy = (role.permissions || []).some((p) => !ALL_PERMISSIONS.includes(p));
    if (hasLegacy || (role.schemaVersion || 1) < 2) {
      const upgradedPerms = sanitizePermissions(role.permissions, { expandLegacy: true });
      const upgradedPolicies = sanitizePolicies(role.policies || ROLE_PRESETS[role.slug]?.policies || {});
      await StaffRole.updateOne(
        { _id: role._id },
        {
          $set: {
            permissions: upgradedPerms,
            policies: upgradedPolicies,
            schemaVersion: 2,
          },
        }
      );
    }
  }

  // Ensure any newly introduced v2 presets (e.g. CALL_CENTER_AGENT, DISPATCH_EXEC) are seeded once
  const missingPresets = Object.entries(ROLE_PRESETS)
    .filter(([slug]) => !existingSlugs.has(slug))
    .map(([slug, preset]) => ({
      name: preset.label,
      slug,
      description: preset.description,
      color: preset.color || 'slate',
      permissions: sanitizePermissions(preset.permissions),
      policies: sanitizePolicies(preset.policies),
      isDefault: true,
      schemaVersion: 2,
    }));

  if (missingPresets.length > 0) {
    try {
      await StaffRole.insertMany(missingPresets, { ordered: false });
    } catch {
      // Ignore race duplicates
    }
  }
};
