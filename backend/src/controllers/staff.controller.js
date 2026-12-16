import mongoose from 'mongoose';
import {
  ALL_PERMISSIONS,
  PERMISSION_GROUPS,
  ROLE_PRESETS,
  STAFF_ROLE_KEYS,
  hasPermission,
  sanitizePermissions,
} from '../config/permissions.js';
import { AuditLog } from '../models/auditLog.model.js';
import { User } from '../models/user.model.js';
import { diffFields, logActivity } from '../services/audit.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const publicStaff = (u, extra = {}) => ({
  _id: u._id,
  name: u.name,
  email: u.email,
  phone: u.phone || '',
  avatar: u.avatar || '',
  role: u.role,
  staffRole: u.staffRole || '',
  permissions: u.role === 'ADMIN' ? ALL_PERMISSIONS : u.permissions || [],
  isActive: u.isActive,
  adminNotes: u.adminNotes || '',
  lastLoginAt: u.lastLoginAt || null,
  lastLoginIp: u.lastLoginIp || '',
  loginCount: u.loginCount || 0,
  createdAt: u.createdAt,
  ...extra,
});

const countActiveAdmins = () => User.countDocuments({ role: 'ADMIN', isActive: true });

/** Resolves the final STAFF role key + permission list from a payload. */
const resolveStaffAccess = ({ staffRole, permissions }) => {
  if (Array.isArray(permissions)) {
    const clean = sanitizePermissions(permissions);
    const presetEntry = Object.entries(ROLE_PRESETS).find(
      ([, p]) => p.permissions.length === clean.length && p.permissions.every((x) => clean.includes(x))
    );
    return { staffRole: presetEntry ? presetEntry[0] : 'CUSTOM', permissions: clean };
  }
  if (staffRole && ROLE_PRESETS[staffRole]) {
    return { staffRole, permissions: [...ROLE_PRESETS[staffRole].permissions] };
  }
  throw new ApiError(400, 'Choose a role preset or select at least one permission');
};

/** A non-super-admin can never grant permissions they do not hold themselves. */
const assertCanGrant = (actor, permissions) => {
  if (actor.role === 'ADMIN') return;
  const missing = permissions.filter((p) => !hasPermission(actor, p));
  if (missing.length > 0) {
    throw new ApiError(403, `You cannot grant permissions you do not have: ${missing.join(', ')}`);
  }
};

const assertCanTouchTarget = (actor, target) => {
  if (target.role === 'ADMIN' && actor.role !== 'ADMIN') {
    throw new ApiError(403, 'Only a Super Admin can modify another Super Admin account');
  }
};

export const getStaffMeta = asyncHandler(async (req, res) => {
  return res.status(200).json(
    new ApiResponse(
      200,
      {
        groups: PERMISSION_GROUPS,
        presets: Object.entries(ROLE_PRESETS).map(([key, p]) => ({ key, ...p })),
        canManageSuperAdmins: req.user.role === 'ADMIN',
        myPermissions: req.user.role === 'ADMIN' ? ALL_PERMISSIONS : req.user.permissions || [],
      },
      'Staff metadata fetched'
    )
  );
});

export const listStaff = asyncHandler(async (req, res) => {
  const { q, role, status } = req.query;
  const filter = { role: { $in: ['ADMIN', 'STAFF'] } };
  if (role && ['ADMIN', 'STAFF'].includes(role)) filter.role = role;
  if (status === 'active') filter.isActive = true;
  if (status === 'suspended') filter.isActive = false;
  if (q && String(q).trim()) {
    const rx = new RegExp(escapeRegex(String(q).trim().slice(0, 60)), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }

  const users = await User.find(filter).sort({ role: 1, createdAt: 1 }).lean();
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const counts = await AuditLog.aggregate([
    {
      $match: {
        createdAt: { $gte: since },
        'actor.id': { $in: users.map((u) => u._id) },
        category: { $ne: 'auth' },
      },
    },
    { $group: { _id: '$actor.id', count: { $sum: 1 }, lastAt: { $max: '$createdAt' } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c]));

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        staff: users.map((u) =>
          publicStaff(u, {
            actions30d: countMap.get(String(u._id))?.count || 0,
            lastActionAt: countMap.get(String(u._id))?.lastAt || null,
          })
        ),
      },
      'Staff fetched'
    )
  );
});

export const createStaff = asyncHandler(async (req, res) => {
  const { name, email, phone, password, role = 'STAFF', staffRole, permissions, adminNotes } = req.body || {};
  const actor = req.user;

  if (!['ADMIN', 'STAFF'].includes(role)) throw new ApiError(400, 'Role must be ADMIN or STAFF');
  if (role === 'ADMIN' && actor.role !== 'ADMIN') {
    throw new ApiError(403, 'Only a Super Admin can create another Super Admin');
  }
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!EMAIL_RX.test(cleanEmail)) throw new ApiError(400, 'A valid email address is required');

  let access = { staffRole: '', permissions: [] };
  if (role === 'STAFF') {
    access = resolveStaffAccess({ staffRole, permissions });
    if (access.permissions.length === 0) throw new ApiError(400, 'Select at least one permission');
    assertCanGrant(actor, access.permissions);
  }

  const existing = await User.findOne({ email: cleanEmail }).select('+passwordHash');
  let user;
  let promoted = false;

  if (existing) {
    if (existing.role !== 'CUSTOMER') {
      throw new ApiError(409, 'This email already belongs to a staff account');
    }
    // Promote an existing customer account into back-office staff
    promoted = true;
    existing.role = role;
    existing.staffRole = access.staffRole;
    existing.permissions = access.permissions;
    existing.createdBy = actor._id;
    if (name) existing.name = String(name).trim();
    if (phone) existing.phone = String(phone).trim();
    if (adminNotes !== undefined) existing.adminNotes = String(adminNotes).slice(0, 500);
    if (password) {
      if (String(password).length < 8) throw new ApiError(400, 'Password must be at least 8 characters');
      existing.passwordHash = String(password);
    }
    existing.isActive = true;
    await existing.save();
    user = existing;
  } else {
    if (!name || String(name).trim().length < 2) throw new ApiError(400, 'Full name is required');
    if (!password || String(password).length < 8) {
      throw new ApiError(400, 'Password must be at least 8 characters');
    }
    user = await User.create({
      name: String(name).trim(),
      email: cleanEmail,
      phone: phone ? String(phone).trim() : undefined,
      passwordHash: String(password),
      role,
      staffRole: access.staffRole,
      permissions: access.permissions,
      adminNotes: adminNotes ? String(adminNotes).slice(0, 500) : '',
      createdBy: actor._id,
    });
  }

  await logActivity(req, {
    action: promoted ? 'staff.promoted' : 'staff.created',
    category: 'staff',
    entityType: 'staff',
    entityId: user._id,
    entityLabel: `${user.name} <${user.email}>`,
    summary: `${promoted ? 'Promoted customer to' : 'Created'} ${
      role === 'ADMIN' ? 'Super Admin' : `staff (${ROLE_PRESETS[access.staffRole]?.label || 'Custom role'})`
    } account for ${user.name}`,
    meta: { role, staffRole: access.staffRole, permissions: access.permissions },
  });

  return res.status(201).json(new ApiResponse(201, { staff: publicStaff(user) }, 'Staff account created'));
});

export const updateStaff = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid user id');
  const actor = req.user;
  const body = req.body || {};

  const target = await User.findById(id);
  if (!target || !['ADMIN', 'STAFF'].includes(target.role)) throw new ApiError(404, 'Staff account not found');
  assertCanTouchTarget(actor, target);

  const isSelf = String(target._id) === String(actor._id);
  const before = publicStaff(target.toObject());

  const touchesAccess =
    body.role !== undefined ||
    body.staffRole !== undefined ||
    body.permissions !== undefined ||
    body.isActive !== undefined;
  if (isSelf && touchesAccess) {
    throw new ApiError(400, 'You cannot change your own role, permissions or active status');
  }

  if (body.name !== undefined) {
    if (String(body.name).trim().length < 2) throw new ApiError(400, 'Full name is required');
    target.name = String(body.name).trim();
  }
  if (body.phone !== undefined) target.phone = String(body.phone || '').trim();
  if (body.adminNotes !== undefined) target.adminNotes = String(body.adminNotes || '').slice(0, 500);

  // Role transitions
  const nextRole = body.role !== undefined ? body.role : target.role;
  if (!['ADMIN', 'STAFF'].includes(nextRole)) throw new ApiError(400, 'Role must be ADMIN or STAFF');
  if (nextRole === 'ADMIN' && actor.role !== 'ADMIN') {
    throw new ApiError(403, 'Only a Super Admin can grant Super Admin access');
  }

  const losingAdmin = target.role === 'ADMIN' && (nextRole !== 'ADMIN' || body.isActive === false);
  if (losingAdmin && (await countActiveAdmins()) <= 1) {
    throw new ApiError(400, 'At least one active Super Admin must remain');
  }

  if (nextRole === 'ADMIN') {
    target.role = 'ADMIN';
    target.staffRole = '';
    target.permissions = [];
  } else {
    target.role = 'STAFF';
    if (body.permissions !== undefined || body.staffRole !== undefined) {
      const access = resolveStaffAccess({ staffRole: body.staffRole, permissions: body.permissions });
      if (access.permissions.length === 0) throw new ApiError(400, 'Select at least one permission');
      assertCanGrant(actor, access.permissions);
      target.staffRole = access.staffRole;
      target.permissions = access.permissions;
    } else if (before.role === 'ADMIN') {
      throw new ApiError(400, 'Choose a role preset or permissions when demoting a Super Admin');
    }
  }

  if (body.isActive !== undefined) {
    target.isActive = Boolean(body.isActive);
    if (!target.isActive) target.refreshTokenHash = undefined;
  }

  await target.save();
  const after = publicStaff(target.toObject());

  const changes = diffFields(before, after, [
    ['name', 'Name'],
    ['phone', 'Phone'],
    ['role', 'Account type'],
    ['staffRole', 'Role preset'],
    ['isActive', 'Active'],
    ['adminNotes', 'Internal notes'],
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
    const permsChanged = changes.some((c) => ['permissions', 'role', 'staffRole'].includes(c.field));
    const suspended = changes.find((c) => c.field === 'isActive');
    await logActivity(req, {
      action: suspended
        ? target.isActive
          ? 'staff.activated'
          : 'staff.suspended'
        : permsChanged
          ? 'staff.access_changed'
          : 'staff.updated',
      category: 'staff',
      entityType: 'staff',
      entityId: target._id,
      entityLabel: `${target.name} <${target.email}>`,
      summary: `Updated staff account of ${target.name}`,
      changes,
    });
  }

  return res.status(200).json(new ApiResponse(200, { staff: after }, 'Staff account updated'));
});

export const resetStaffPassword = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const password = String(req.body?.password || '');
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid user id');
  if (password.length < 8) throw new ApiError(400, 'Password must be at least 8 characters');

  const target = await User.findById(id).select('+passwordHash +refreshTokenHash');
  if (!target || !['ADMIN', 'STAFF'].includes(target.role)) throw new ApiError(404, 'Staff account not found');
  assertCanTouchTarget(req.user, target);

  target.passwordHash = password;
  target.refreshTokenHash = undefined;
  await target.save();

  await logActivity(req, {
    action: 'staff.password_reset',
    category: 'staff',
    entityType: 'staff',
    entityId: target._id,
    entityLabel: `${target.name} <${target.email}>`,
    summary: `Reset password of ${target.name} and signed out all sessions`,
  });

  return res.status(200).json(new ApiResponse(200, null, 'Password reset. The user has been signed out.'));
});

export const revokeStaffSessions = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid user id');
  const target = await User.findById(id);
  if (!target || !['ADMIN', 'STAFF'].includes(target.role)) throw new ApiError(404, 'Staff account not found');
  assertCanTouchTarget(req.user, target);

  await User.updateOne({ _id: target._id }, { $unset: { refreshTokenHash: 1 } });

  await logActivity(req, {
    action: 'staff.sessions_revoked',
    category: 'staff',
    entityType: 'staff',
    entityId: target._id,
    entityLabel: `${target.name} <${target.email}>`,
    summary: `Revoked login sessions of ${target.name}`,
  });

  return res.status(200).json(new ApiResponse(200, null, 'Sessions revoked'));
});

/** Removes back-office access (account is kept as a normal customer). */
export const removeStaffAccess = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw new ApiError(400, 'Invalid user id');
  if (String(id) === String(req.user._id)) throw new ApiError(400, 'You cannot remove your own access');

  const target = await User.findById(id);
  if (!target || !['ADMIN', 'STAFF'].includes(target.role)) throw new ApiError(404, 'Staff account not found');
  assertCanTouchTarget(req.user, target);

  if (target.role === 'ADMIN' && target.isActive && (await countActiveAdmins()) <= 1) {
    throw new ApiError(400, 'At least one active Super Admin must remain');
  }

  const previousRole = target.role;
  target.role = 'CUSTOMER';
  target.staffRole = '';
  target.permissions = [];
  target.refreshTokenHash = undefined;
  await target.save();

  await logActivity(req, {
    action: 'staff.access_removed',
    category: 'staff',
    entityType: 'staff',
    entityId: target._id,
    entityLabel: `${target.name} <${target.email}>`,
    summary: `Removed back-office access from ${target.name} (was ${previousRole})`,
    changes: [{ field: 'role', label: 'Account type', from: previousRole, to: 'CUSTOMER' }],
  });

  return res.status(200).json(new ApiResponse(200, null, 'Back-office access removed'));
});

export { STAFF_ROLE_KEYS };
