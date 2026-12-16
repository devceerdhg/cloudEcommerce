import mongoose from 'mongoose';
import { ROLE_PRESETS, sanitizePermissions } from '../config/permissions.js';

const PRESET_COLORS = {
  MANAGER: 'indigo',
  ORDER_MANAGER: 'emerald',
  SUPPORT: 'sky',
  CONTENT_EDITOR: 'purple',
  MARKETER: 'rose',
  ACCOUNTANT: 'amber',
  VIEWER: 'slate',
};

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
    isDefault: {
      type: Boolean,
      default: false,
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
 * Seeds the 7 default WordPress-style roles once if the collection is empty.
 * After initial seeding, admins are free to rename, edit, or delete any role.
 */
export const ensureDefaultStaffRoles = async () => {
  const existingCount = await StaffRole.countDocuments();
  if (existingCount > 0) return;

  const seedDocs = Object.entries(ROLE_PRESETS).map(([slug, preset]) => ({
    name: preset.label,
    slug,
    description: preset.description,
    color: PRESET_COLORS[slug] || 'slate',
    permissions: sanitizePermissions(preset.permissions),
    isDefault: true,
  }));

  try {
    await StaffRole.insertMany(seedDocs, { ordered: false });
  } catch {
    // Ignore duplicate key race if two concurrent requests seed simultaneously
  }
};
