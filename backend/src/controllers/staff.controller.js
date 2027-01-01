import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import {
  ALL_PERMISSIONS,
  DEFAULT_ROLE_POLICIES,
  PERMISSION_GROUPS,
  ROLE_PRESETS,
  STAFF_ROLE_KEYS,
  computeEffectivePermissions,
  getEffectivePolicies,
  hasPermission,
  sanitizeOverrides,
  sanitizePermissions,
  sanitizePolicies,
} from '../config/permissions.js';
import { AuditLog } from '../models/auditLog.model.js';
import { StaffRole, ensureDefaultStaffRoles } from '../models/staffRole.model.js';
import { User } from '../models/user.model.js';
import { diffFields, logActivity } from '../services/audit.service.js';
import { getCookieOptions } from '../services/authSession.service.js';
import { removeUserPushSubscriptions } from '../services/pushNotification.service.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const publicStaff = (u, extra = {}) => {
  const overrides = sanitizeOverrides(u.permissionOverrides);
  const isAdmin = u.role === 'ADMIN';
  return {
    _id: u._id,
    name: u.name,
    email: u.email,
    phone: u.phone || '',
    avatar: u.avatar || '',
    role: u.role,
    staffRoleId: u.staffRoleId || null,
    staffRole: u.staffRole || '',
    staffRoleName: u.staffRoleName || ROLE_PRESETS[u.staffRole]?.label || '',
    permissions: isAdmin ? ALL_PERMISSIONS : computeEffectivePermissions(u.permissions, overrides),
    permissionOverrides: isAdmin ? { grant: [], deny: [] } : overrides,
    assignedWarehouses: Array.isArray(u.assignedWarehouses) ? u.assignedWarehouses : [],
    policies: getEffectivePolicies(u),
    isActive: u.isActive,
    adminNotes: u.adminNotes || '',
    lastLoginAt: u.lastLoginAt || null,
    lastLoginIp: u.lastLoginIp || '',
    loginCount: u.loginCount || 0,
    createdAt: u.createdAt,
    ...extra,
  };
};

const countActiveAdmins = () => User.countDocuments({ role: 'ADMIN', isActive: true });

/** Resolves the final STAFF role id, slug, display name, base permissions, and policies from a payload. */
const resolveStaffAccess = async ({ staffRoleId, staffRole, permissions }) => {
  if (staffRoleId) {
    if (!mongoose.isValidObjectId(staffRoleId)) {
      throw new ApiError(400, 'Invalid user role selected');
    }
    const doc = await StaffRole.findById(staffRoleId).lean();
    if (!doc) {
      throw new ApiError(404, 'Selected user role was not found');
    }
    return {
      staffRoleId: doc._id,
      staffRole: doc.slug,
      staffRoleName: doc.name,
      permissions: sanitizePermissions(doc.permissions),
      rolePolicies: sanitizePolicies(doc.policies),
    };
  }

  if (staffRole) {
    await ensureDefaultStaffRoles();
    const doc = await StaffRole.findOne({ slug: String(staffRole).toUpperCase() }).lean();
    if (doc) {
      return {
        staffRoleId: doc._id,
        staffRole: doc.slug,
        staffRoleName: doc.name,
        permissions: sanitizePermissions(doc.permissions),
        rolePolicies: sanitizePolicies(doc.policies),
      };
    }
    if (ROLE_PRESETS[staffRole]) {
      return {
        staffRoleId: null,
        staffRole,
        staffRoleName: ROLE_PRESETS[staffRole].label,
        permissions: sanitizePermissions(ROLE_PRESETS[staffRole].permissions),
        rolePolicies: sanitizePolicies(ROLE_PRESETS[staffRole].policies),
      };
    }
  }

  if (Array.isArray(permissions)) {
    const clean = sanitizePermissions(permissions);
    const presetEntry = Object.entries(ROLE_PRESETS).find(
      ([, p]) => p.permissions.length === clean.length && p.permissions.every((x) => clean.includes(x))
    );
    return {
      staffRoleId: null,
      staffRole: presetEntry ? presetEntry[0] : 'CUSTOM',
      staffRoleName: presetEntry ? presetEntry[1].label : 'Custom Role',
      permissions: clean,
      rolePolicies: sanitizePolicies(presetEntry ? presetEntry[1].policies : {}),
    };
  }

  throw new ApiError(400, 'Select a User Role for this staff member');
};

/** A non-super-admin can never grant permissions they do not hold themselves. */
const assertCanGrant = (actor, permissions) => {
  if (actor.role === 'ADMIN') return;
  const missing = permissions.filter((p) => !hasPermission(actor, p));
  if (missing.length > 0) {
    throw new ApiError(403, `You cannot grant permissions you do not have: ${missing.slice(0, 6).join(', ')}${missing.length > 6 ? '...' : ''}`);
  }
};

const assertCanTouchTarget = (actor, target) => {
  if (target.role === 'ADMIN' && actor.role !== 'ADMIN') {
    throw new ApiError(403, 'Only a Super Admin can modify another Super Admin account');
  }
};

export const getStaffMeta = asyncHandler(async (req, res) => {
  await ensureDefaultStaffRoles();
  const roles = await StaffRole.find().sort({ isDefault: -1, createdAt: 1 }).lean();

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        roles: roles.map((r) => ({
          ...r,
          permissions: sanitizePermissions(r.permissions),
          policies: sanitizePolicies(r.policies),
        })),
        groups: PERMISSION_GROUPS,
        defaultPolicies: DEFAULT_ROLE_POLICIES,
        totalPermissions: ALL_PERMISSIONS.length,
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
  const {
    name,
    email,
    phone,
    password,
    role = 'STAFF',
    staffRoleId,
    staffRole,
    permissions,
    permissionOverrides,
    assignedWarehouses,
    adminNotes,
  } = req.body || {};
  const actor = req.user;

  if (!['ADMIN', 'STAFF'].includes(role)) throw new ApiError(400, 'Role must be ADMIN or STAFF');
  if (role === 'ADMIN' && actor.role !== 'ADMIN') {
    throw new ApiError(403, 'Only a Super Admin can create another Super Admin');
  }
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!EMAIL_RX.test(cleanEmail)) throw new ApiError(400, 'A valid email address is required');

  let access = {
    staffRoleId: null,
    staffRole: '',
    staffRoleName: '',
    permissions: [],
    rolePolicies: sanitizePolicies({}),
  };
  let cleanOverrides = { grant: [], deny: [] };
  const cleanWarehouses = Array.isArray(assignedWarehouses)
    ? [...new Set(assignedWarehouses.map((w) => String(w || '').trim()).filter(Boolean))]
    : [];

  if (role === 'STAFF') {
    access = await resolveStaffAccess({ staffRoleId, staffRole, permissions });
    cleanOverrides = sanitizeOverrides(permissionOverrides);
    const effective = computeEffectivePermissions(access.permissions, cleanOverrides);
    if (effective.length === 0) throw new ApiError(400, 'Selected role has no effective permissions');
    assertCanGrant(actor, effective);
    access.permissions = effective;
  }

  const existing = await User.findOne({ email: cleanEmail }).select('+passwordHash');
  let user;
  let promoted = false;

  if (existing) {
    if (existing.role !== 'CUSTOMER') {
      throw new ApiError(409, 'This email already belongs to a staff account');
    }
    promoted = true;
    existing.role = role;
    existing.staffRoleId = access.staffRoleId;
    existing.staffRole = access.staffRole;
    existing.staffRoleName = access.staffRoleName;
    existing.permissions = access.permissions;
    existing.permissionOverrides = cleanOverrides;
    existing.assignedWarehouses = cleanWarehouses;
    existing.rolePolicies = access.rolePolicies;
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
      staffRoleId: access.staffRoleId,
      staffRole: access.staffRole,
      staffRoleName: access.staffRoleName,
      permissions: access.permissions,
      permissionOverrides: cleanOverrides,
      assignedWarehouses: cleanWarehouses,
      rolePolicies: access.rolePolicies,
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
      role === 'ADMIN' ? 'Super Admin' : `staff (${access.staffRoleName || 'Custom role'})`
    } account for ${user.name}`,
    meta: { role, staffRole: access.staffRole, staffRoleName: access.staffRoleName, overrides: cleanOverrides },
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
    body.staffRoleId !== undefined ||
    body.staffRole !== undefined ||
    body.permissions !== undefined ||
    body.permissionOverrides !== undefined ||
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
  if (Array.isArray(body.assignedWarehouses)) {
    target.assignedWarehouses = [...new Set(body.assignedWarehouses.map((w) => String(w || '').trim()).filter(Boolean))];
  }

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
    target.staffRoleId = null;
    target.staffRole = '';
    target.staffRoleName = '';
    target.permissions = [];
    target.permissionOverrides = { grant: [], deny: [] };
    target.rolePolicies = null;
  } else {
    target.role = 'STAFF';
    const nextOverrides =
      body.permissionOverrides !== undefined
        ? sanitizeOverrides(body.permissionOverrides)
        : sanitizeOverrides(target.permissionOverrides);

    if (body.staffRoleId !== undefined || body.staffRole !== undefined || body.permissions !== undefined) {
      const access = await resolveStaffAccess({
        staffRoleId: body.staffRoleId,
        staffRole: body.staffRole,
        permissions: body.permissions,
      });
      const effective = computeEffectivePermissions(access.permissions, nextOverrides);
      if (effective.length === 0) throw new ApiError(400, 'Selected role has no effective permissions');
      assertCanGrant(actor, effective);
      target.staffRoleId = access.staffRoleId;
      target.staffRole = access.staffRole;
      target.staffRoleName = access.staffRoleName;
      target.permissions = effective;
      target.permissionOverrides = nextOverrides;
      target.rolePolicies = access.rolePolicies;
    } else if (body.permissionOverrides !== undefined) {
      // Re-resolve base role permissions when only overrides changed
      let basePerms = target.permissions || [];
      if (target.staffRoleId) {
        const roleDoc = await StaffRole.findById(target.staffRoleId).lean();
        if (roleDoc) {
          basePerms = sanitizePermissions(roleDoc.permissions);
          target.rolePolicies = sanitizePolicies(roleDoc.policies);
        }
      }
      const effective = computeEffectivePermissions(basePerms, nextOverrides);
      if (effective.length === 0) throw new ApiError(400, 'Staff must retain at least one effective permission');
      assertCanGrant(actor, effective);
      target.permissionOverrides = nextOverrides;
      target.permissions = effective;
    } else if (before.role === 'ADMIN') {
      throw new ApiError(400, 'Choose a User Role when demoting a Super Admin');
    }
  }

  if (body.isActive !== undefined) {
    target.isActive = Boolean(body.isActive);
    if (!target.isActive) {
      target.refreshTokenHash = undefined;
      target.refreshSessions = [];
      removeUserPushSubscriptions(target._id).catch(() => {});
    }
  }

  await target.save();
  const after = publicStaff(target.toObject());

  const changes = diffFields(before, after, [
    ['name', 'Name'],
    ['phone', 'Phone'],
    ['role', 'Account type'],
    ['staffRoleName', 'Assigned Role'],
    ['isActive', 'Active'],
    ['adminNotes', 'Internal notes'],
  ]);
  const addedPerms = after.permissions.filter((p) => !before.permissions.includes(p));
  const removedPerms = before.permissions.filter((p) => !after.permissions.includes(p));
  if (addedPerms.length || removedPerms.length) {
    changes.push({
      field: 'permissions',
      label: 'Effective Permissions',
      from: removedPerms.length ? `removed ${removedPerms.length}: ${removedPerms.slice(0, 8).join(', ')}` : '—',
      to: addedPerms.length ? `added ${addedPerms.length}: ${addedPerms.slice(0, 8).join(', ')}` : '—',
    });
  }

  if (changes.length > 0) {
    const permsChanged = changes.some((c) => ['permissions', 'role', 'staffRoleName'].includes(c.field));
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

  const target = await User.findById(id).select('+passwordHash +refreshTokenHash +refreshSessions');
  if (!target || !['ADMIN', 'STAFF'].includes(target.role)) throw new ApiError(404, 'Staff account not found');
  assertCanTouchTarget(req.user, target);

  target.passwordHash = password;
  target.refreshTokenHash = undefined;
  target.refreshSessions = [];
  await target.save();
  removeUserPushSubscriptions(target._id).catch(() => {});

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

  await User.updateOne({ _id: target._id }, { $unset: { refreshTokenHash: 1 }, $set: { refreshSessions: [] } });
  removeUserPushSubscriptions(target._id).catch(() => {});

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
  target.staffRoleId = null;
  target.staffRole = '';
  target.staffRoleName = '';
  target.permissions = [];
  target.permissionOverrides = { grant: [], deny: [] };
  target.rolePolicies = null;
  target.refreshTokenHash = undefined;
  target.refreshSessions = [];
  await target.save();
  removeUserPushSubscriptions(target._id).catch(() => {});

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

export const impersonateUser = asyncHandler(async (req, res) => {
  if (req.user?.role !== 'ADMIN') {
    throw new ApiError(403, 'Only a Super Admin can log in as another user');
  }
  const targetId = String(req.params.id || '').trim();
  if (!mongoose.isValidObjectId(targetId)) {
    throw new ApiError(400, 'Invalid user ID');
  }
  if (String(req.user._id) === targetId) {
    throw new ApiError(400, 'You are already logged in as yourself');
  }

  const target = await User.findById(targetId);
  if (!target || !target.isActive) {
    throw new ApiError(404, 'User not found or inactive');
  }
  if (target.role === 'ADMIN') {
    throw new ApiError(403, 'Cannot impersonate another Super Admin account');
  }

  const twoHoursMs = 2 * 60 * 60 * 1000;
  const impersonatorToken = jwt.sign(
    { sub: req.user._id.toString(), role: 'ADMIN', imp: true },
    env.jwtAccessSecret,
    { expiresIn: '2h' }
  );
  const accessToken = jwt.sign(
    { sub: target._id.toString(), role: target.role, impBy: req.user._id.toString() },
    env.jwtAccessSecret,
    { expiresIn: '2h' }
  );

  // Store original Admin token safely in HTTP-only cookie and clear refreshToken
  // so impersonation never mutates or leaks the target user's real sessions.
  res.cookie('impersonatorToken', impersonatorToken, getCookieOptions(twoHoursMs));
  res.cookie('accessToken', accessToken, getCookieOptions(twoHoursMs));
  res.clearCookie('refreshToken', {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: env.cookieSameSite,
    path: '/',
  });

  await logActivity(req, {
    action: 'auth.impersonate_start',
    category: 'auth',
    entityType: 'staff',
    entityId: target._id,
    entityLabel: `${target.name} <${target.email}>`,
    summary: `${req.user.name} logged in directly as ${target.name} (${target.staffRoleName || target.role})`,
  }).catch(() => {});

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        user: target.toSafeObject(),
        impersonation: { active: true, adminId: req.user._id.toString() },
      },
      `Now logged in as ${target.name}`
    )
  );
});

export { STAFF_ROLE_KEYS };
