import mongoose from 'mongoose';
import slugify from 'slugify';
import {
  ALL_PERMISSIONS,
  PERMISSION_GROUPS,
  hasPermission,
  sanitizePermissions,
} from '../config/permissions.js';
import { StaffRole, ensureDefaultStaffRoles } from '../models/staffRole.model.js';
import { User } from '../models/user.model.js';
import { diffFields, logActivity } from '../services/audit.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const ALLOWED_COLORS = ['indigo', 'emerald', 'amber', 'rose', 'sky', 'purple', 'slate'];

const assertCanGrant = (actor, permissions) => {
  if (actor.role === 'ADMIN') return;
  const missing = permissions.filter((p) => !hasPermission(actor, p));
  if (missing.length > 0) {
    throw new ApiError(403, `You cannot grant permissions you do not have: ${missing.join(', ')}`);
  }
};

export const listRoles = asyncHandler(async (req, res) => {
  await ensureDefaultStaffRoles();
  const [roles, counts] = await Promise.all([
    StaffRole.find().sort({ isDefault: -1, createdAt: 1 }).lean(),
    User.aggregate([
      { $match: { role: 'STAFF' } },
      {
        $group: {
          _id: { id: '$staffRoleId', slug: '$staffRole' },
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const byId = new Map();
  const byLegacySlug = new Map();
  for (const row of counts) {
    if (row._id?.id) {
      const k = String(row._id.id);
      byId.set(k, (byId.get(k) || 0) + row.count);
    } else if (row._id?.slug) {
      const s = String(row._id.slug).toUpperCase();
      byLegacySlug.set(s, (byLegacySlug.get(s) || 0) + row.count);
    }
  }

  const enriched = roles.map((r) => ({
    ...r,
    memberCount: (byId.get(String(r._id)) || 0) + (byLegacySlug.get(String(r.slug).toUpperCase()) || 0),
  }));

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        roles: enriched,
        groups: PERMISSION_GROUPS,
        canManageSuperAdmins: req.user.role === 'ADMIN',
        myPermissions: req.user.role === 'ADMIN' ? ALL_PERMISSIONS : req.user.permissions || [],
      },
      'User roles fetched'
    )
  );
});

export const createRole = asyncHandler(async (req, res) => {
  const { name, description = '', color = 'indigo', permissions = [] } = req.body || {};
  const cleanName = String(name || '').trim();
  if (cleanName.length < 2) {
    throw new ApiError(400, 'Role name must be at least 2 characters');
  }

  const cleanPerms = sanitizePermissions(permissions);
  if (cleanPerms.length === 0) {
    throw new ApiError(400, 'Select at least one permission for this role');
  }
  assertCanGrant(req.user, cleanPerms);

  await ensureDefaultStaffRoles();
  let slug = slugify(cleanName, { lower: false, strict: true, replacement: '_' }).toUpperCase();
  if (!slug) slug = `ROLE_${Date.now().toString(36).toUpperCase()}`;
  const slugConflict = await StaffRole.exists({ slug });
  if (slugConflict) {
    slug = `${slug}_${Date.now().toString(36).slice(-4).toUpperCase()}`;
  }

  const safeColor = ALLOWED_COLORS.includes(color) ? color : 'indigo';
  const role = await StaffRole.create({
    name: cleanName,
    slug,
    description: String(description || '').trim().slice(0, 240),
    color: safeColor,
    permissions: cleanPerms,
    isDefault: false,
    createdBy: req.user._id,
  });

  await logActivity(req, {
    action: 'role.created',
    category: 'staff',
    entityType: 'role',
    entityId: role._id,
    entityLabel: role.name,
    summary: `Created user role "${role.name}" with ${cleanPerms.length} permission(s)`,
    meta: { slug: role.slug, permissions: cleanPerms },
  });

  return res.status(201).json(new ApiResponse(201, { role: { ...role.toObject(), memberCount: 0 } }, 'Role created'));
});

export const updateRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid role id');

  const role = await StaffRole.findById(id);
  if (!role) throw new ApiError(404, 'Role not found');

  assertCanGrant(req.user, role.permissions || []);

  const before = role.toObject();
  const { name, description, color, permissions } = req.body || {};

  if (name !== undefined) {
    const cleanName = String(name).trim();
    if (cleanName.length < 2) throw new ApiError(400, 'Role name must be at least 2 characters');
    role.name = cleanName;
  }
  if (description !== undefined) {
    role.description = String(description || '').trim().slice(0, 240);
  }
  if (color !== undefined && ALLOWED_COLORS.includes(color)) {
    role.color = color;
  }
  if (permissions !== undefined) {
    const cleanPerms = sanitizePermissions(permissions);
    if (cleanPerms.length === 0) {
      throw new ApiError(400, 'Select at least one permission for this role');
    }
    assertCanGrant(req.user, cleanPerms);
    role.permissions = cleanPerms;
  }

  await role.save();

  // Propagate updated role name & permissions live to all assigned STAFF accounts
  const syncResult = await User.updateMany(
    {
      role: 'STAFF',
      $or: [{ staffRoleId: role._id }, { staffRoleId: null, staffRole: role.slug }],
    },
    {
      $set: {
        staffRoleId: role._id,
        staffRole: role.slug,
        staffRoleName: role.name,
        permissions: role.permissions,
      },
    }
  );
  const affectedStaffCount = syncResult?.modifiedCount ?? syncResult?.matchedCount ?? 0;

  const after = role.toObject();
  const changes = diffFields(before, after, [
    ['name', 'Role Name'],
    ['description', 'Description'],
    ['color', 'Badge Color'],
  ]);
  const addedPerms = after.permissions.filter((p) => !before.permissions.includes(p));
  const removedPerms = before.permissions.filter((p) => !after.permissions.includes(p));
  if (addedPerms.length || removedPerms.length) {
    changes.push({
      field: 'permissions',
      label: 'Permissions',
      from: removedPerms.length ? `removed: ${removedPerms.join(', ')}` : '—',
      to: addedPerms.length ? `added: ${addedPerms.join(', ')}` : '—',
    });
  }

  if (changes.length > 0) {
    await logActivity(req, {
      action: 'role.updated',
      category: 'staff',
      entityType: 'role',
      entityId: role._id,
      entityLabel: role.name,
      summary: `Updated role "${role.name}" (synced to ${affectedStaffCount} staff member(s))`,
      changes,
      meta: { affectedStaffCount },
    });
  }

  const memberCount = await User.countDocuments({
    role: 'STAFF',
    $or: [{ staffRoleId: role._id }, { staffRoleId: null, staffRole: role.slug }],
  });

  return res
    .status(200)
    .json(new ApiResponse(200, { role: { ...after, memberCount }, affectedStaffCount }, 'Role updated'));
});

export const deleteRole = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid role id');

  const role = await StaffRole.findById(id);
  if (!role) throw new ApiError(404, 'Role not found');

  assertCanGrant(req.user, role.permissions || []);

  const assignedFilter = {
    role: 'STAFF',
    $or: [{ staffRoleId: role._id }, { staffRoleId: null, staffRole: role.slug }],
  };
  const assignedCount = await User.countDocuments(assignedFilter);

  const reassignRoleId = req.query.reassignRoleId || req.body?.reassignRoleId || '';
  let replacement = null;

  if (assignedCount > 0) {
    if (!reassignRoleId || !mongoose.isValidObjectId(reassignRoleId)) {
      throw new ApiError(
        400,
        `Cannot delete "${role.name}" while ${assignedCount} staff member(s) are assigned. Select a replacement role to reassign them.`
      );
    }
    if (String(reassignRoleId) === String(role._id)) {
      throw new ApiError(400, 'Replacement role must be different from the role being deleted');
    }
    replacement = await StaffRole.findById(reassignRoleId).lean();
    if (!replacement) {
      throw new ApiError(404, 'Replacement role not found');
    }
    assertCanGrant(req.user, replacement.permissions || []);

    await User.updateMany(assignedFilter, {
      $set: {
        staffRoleId: replacement._id,
        staffRole: replacement.slug,
        staffRoleName: replacement.name,
        permissions: sanitizePermissions(replacement.permissions),
      },
    });
  }

  await role.deleteOne();

  await logActivity(req, {
    action: 'role.deleted',
    category: 'staff',
    entityType: 'role',
    entityId: role._id,
    entityLabel: role.name,
    summary: replacement
      ? `Deleted role "${role.name}" and reassigned ${assignedCount} staff member(s) to "${replacement.name}"`
      : `Deleted role "${role.name}"`,
    meta: {
      reassignedCount: assignedCount,
      replacementRole: replacement ? replacement.name : null,
    },
  });

  return res.status(200).json(
    new ApiResponse(
      200,
      { deletedRoleId: role._id, reassignedCount: assignedCount },
      replacement
        ? `Role deleted and ${assignedCount} staff member(s) reassigned to "${replacement.name}"`
        : 'Role deleted'
    )
  );
});
