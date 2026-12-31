import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CheckCircle2,
  Copy,
  Gift,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Plus,
  ShieldAlert,
  StickyNote,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { adminApi } from '../../../api/admin.api';
import { StatusBadge } from '../../../components/admin/StatusBadge';
import { CustomDatePicker, CustomSelect } from '../../../components/common/FormControls';
import { formatPrice } from '../../../utils/formatPrice';
import { useDateFormat } from '../../../utils/formatDate';
import { useAuthStore } from '../../../store/authStore';
import { hasPermission } from '../../../utils/permissions';
import { useSoftphoneStore } from '../../../store/softphoneStore';
import { CallActionButton } from './CallActionButton';
import { SoftphoneFlatBar } from './SoftphoneWidget';

const TAG_PRESETS = ['VIP', 'Wholesale', 'Verified', 'Gift Buyer', 'Fragile', 'Late Payer'];

const OUTCOME_OPTIONS = [
  { value: 'NOTE', label: 'General Note' },
  { value: 'CALL_CONFIRMED', label: 'Call Confirmed' },
  { value: 'NO_ANSWER', label: 'No Answer' },
  { value: 'CALLBACK', label: 'Callback Requested' },
  { value: 'WHATSAPP', label: 'WhatsApp Follow-up' },
  { value: 'MESSENGER', label: 'Messenger Follow-up' },
];

const RISK_OPTIONS = [
  { value: 'NORMAL', label: 'Normal (Trusted)' },
  { value: 'WATCH', label: 'Watchlist' },
  { value: 'HIGH_RISK', label: 'High Risk (Frequent Cancel)' },
  { value: 'BLOCKED', label: 'Blocked' },
];

export function buildWhatsAppLink(phone, message = '') {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  const intl = digits.startsWith('88') ? digits : `88${digits}`;
  const qs = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${intl}${qs}`;
}

function maskPhone(phone) {
  const s = String(phone || '').trim();
  if (!s) return '';
  if (s.length <= 5) return '•••••';
  return `${s.slice(0, 3)}${'•'.repeat(Math.max(3, s.length - 5))}${s.slice(-2)}`;
}

function maskEmail(email) {
  const s = String(email || '').trim();
  if (!s) return '';
  const [local, domain] = s.split('@');
  if (!domain) return '•••••';
  return `${local.slice(0, Math.min(2, local.length))}•••@${domain}`;
}

export function Customer360Drawer({ customerKey, onClose }) {
  const currentUser = useAuthStore((s) => s.user);
  const { formatDate, formatDateTime } = useDateFormat();
  const queryClient = useQueryClient();
  const canEditCustomer = hasPermission(currentUser, 'customers.edit');
  const canManageStatus = hasPermission(currentUser, 'customers.status_manage');
  const canViewPii = hasPermission(currentUser, 'customers.view_unmasked_pii');
  const canUseSoftphone = hasPermission(currentUser, 'pbx.use_softphone');
  const registerDrawer = useSoftphoneStore((s) => s.registerDrawer);

  useEffect(() => {
    if (!customerKey) return undefined;
    registerDrawer(true);
    return () => registerDrawer(false);
  }, [customerKey, registerDrawer]);
  const canIssueCoupons = hasPermission(currentUser, 'coupons.manage');

  const [tab, setTab] = useState('overview');
  const [newTagInput, setNewTagInput] = useState('');
  const [noteText, setNoteText] = useState('');
  const [noteOutcome, setNoteOutcome] = useState('NOTE');
  const [nextFollowUpAt, setNextFollowUpAt] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  const [vipForm, setVipForm] = useState({
    code: '',
    discountType: 'PERCENTAGE',
    discountValue: '15',
    minOrderAmount: '0',
    freeShipping: true,
    validDays: '14',
  });
  const [issuingCoupon, setIssuingCoupon] = useState(false);
  const [issuedCoupon, setIssuedCoupon] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['crm', 'customer', customerKey],
    queryFn: () => adminApi.getCrmCustomer360(customerKey),
    enabled: Boolean(customerKey),
  });

  if (!customerKey) return null;

  const customer = data?.customer;
  const orders = data?.orders || [];
  const reviews = data?.reviews || [];
  const notes = data?.notes || [];

  const refreshAll = () => {
    queryClient.invalidateQueries({ queryKey: ['crm', 'customer', customerKey] });
    queryClient.invalidateQueries({ queryKey: ['crm', 'customers'] });
  };

  const handleUpdateProfile = async (patch) => {
    const isStatusPatch = Object.prototype.hasOwnProperty.call(patch, 'isActive');
    if (isStatusPatch && !canManageStatus) return;
    if (!isStatusPatch && !canEditCustomer) return;
    try {
      await adminApi.updateCrmCustomer(customerKey, patch);
      toast.success('Customer CRM updated');
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Update failed');
    }
  };

  const handleAddTag = async (rawTag) => {
    const clean = String(rawTag || '').trim();
    if (!clean || !customer) return;
    if (customer.tags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      setNewTagInput('');
      return;
    }
    await handleUpdateProfile({ tags: [...customer.tags, clean] });
    setNewTagInput('');
  };

  const handleRemoveTag = async (tag) => {
    if (!customer) return;
    await handleUpdateProfile({ tags: customer.tags.filter((t) => t !== tag) });
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      await adminApi.addCrmNote(customerKey, {
        text: noteText.trim(),
        outcome: noteOutcome,
        nextFollowUpAt: nextFollowUpAt || null,
      });
      toast.success('Follow-up log saved');
      setNoteText('');
      setNextFollowUpAt('');
      refreshAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save note');
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async (noteId) => {
    try {
      await adminApi.deleteCrmNote(customerKey, noteId);
      toast.success('Note deleted');
      refreshAll();
    } catch {
      toast.error('Failed to delete note');
    }
  };

  const handleIssueVipCoupon = async (e) => {
    e.preventDefault();
    setIssuingCoupon(true);
    try {
      const res = await adminApi.createCrmVipCoupon(customerKey, {
        code: vipForm.code.trim() || undefined,
        discountType: vipForm.discountType,
        discountValue: Number(vipForm.discountValue || 10),
        minOrderAmount: Number(vipForm.minOrderAmount || 0),
        freeShipping: vipForm.freeShipping,
        validDays: Number(vipForm.validDays || 14),
      });
      setIssuedCoupon(res.coupon);
      toast.success(`VIP Coupon ${res.coupon.code} created`);
      queryClient.invalidateQueries({ queryKey: ['admin', 'coupons'] });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not issue VIP coupon');
    } finally {
      setIssuingCoupon(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2.5 sm:p-6">
      <div
        className="animate-backdrop-in fixed inset-0 bg-slate-900/50"
        onClick={onClose}
      />
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-pop relative flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:rounded-3xl"
      >
        {/* Pinned Corner Close Button */}
        <button
          type="button"
          onClick={onClose}
          title="Close"
          aria-label="Close modal"
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-200/70 sm:right-4 sm:top-4"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Flat Embedded Softphone Bar (when in call / post-call) */}
        {canUseSoftphone && <SoftphoneFlatBar />}

        {/* Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/70 py-3.5 pl-4 pr-14 sm:pl-6 sm:pr-16">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                {customer?.name || 'Loading customer...'}
              </h2>
              {customer && (
                <>
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                    {customer.segment}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      customer.isRegistered
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {customer.isRegistered ? 'Registered' : 'Guest'}
                  </span>
                  {customer.riskLevel !== 'NORMAL' && (
                    <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-700">
                      {customer.riskLevel}
                    </span>
                  )}
                </>
              )}
            </div>
            {customer && (
              <p className="mt-0.5 text-[11px] text-slate-500">
                {customer.phone ? (canViewPii ? customer.phone : maskPhone(customer.phone)) : 'No phone'}
                {customer.email ? ` · ${canViewPii ? customer.email : maskEmail(customer.email)}` : ''}
                {customer.cities?.length > 0 ? ` · ${customer.cities.join(', ')}` : ''}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2">
            {customer?.phone && (
              <>
                {canUseSoftphone && (
                  <CallActionButton
                    phone={customer.phone}
                    label="Call"
                    variant="button"
                    showDirectSoftphone
                  />
                )}
                {canViewPii && (
                  <a
                    href={buildWhatsAppLink(
                      customer.phone,
                      `Assalamu Alaikum ${customer.name}, reaching out from Maison Rose regarding your order.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp
                  </a>
                )}
              </>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="no-scrollbar flex shrink-0 gap-1.5 overflow-x-auto border-b border-slate-200 bg-slate-50 px-4 py-2.5 sm:px-6">
          {[
            { id: 'overview', label: `360° Overview (${orders.length})`, icon: Package },
            { id: 'crm', label: `Tags, Risk & Notes (${notes.length})`, icon: StickyNote },
            ...(canIssueCoupons ? [{ id: 'coupon', label: 'VIP Coupon', icon: Gift }] : []),
          ].map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex min-h-[36px] shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  active ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4 text-xs sm:p-6">
          {isLoading || !customer ? (
            <div className="py-12 text-center text-slate-400">Loading 360° customer profile...</div>
          ) : (
            <>
              {tab === 'overview' && (
                <div className="space-y-5">
                  {/* KPIs */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Lifetime Spend
                      </p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {formatPrice(customer.lifetimeSpend)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Avg Order (AOV)
                      </p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {formatPrice(customer.avgOrderValue)}
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Delivery Success
                      </p>
                      <p
                        className={`mt-1 text-lg font-bold ${
                          customer.deliverySuccessRate >= 80
                            ? 'text-emerald-600'
                            : customer.deliverySuccessRate >= 50
                              ? 'text-amber-600'
                              : 'text-rose-600'
                        }`}
                      >
                        {customer.deliverySuccessRate}%
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {customer.deliveredOrders} delivered · {customer.cancelledOrders} cancelled
                      </p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                        Total Orders
                      </p>
                      <p className="mt-1 text-lg font-bold text-slate-900">
                        {customer.totalOrders}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {customer.lastOrderAt
                          ? `Last: ${formatDate(customer.lastOrderAt)}`
                          : 'No orders yet'}
                      </p>
                    </div>
                  </div>

                  {/* Contact & Addresses */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2 rounded-2xl border border-slate-200 p-4">
                      <p className="font-bold text-slate-900">Contact &amp; Account</p>
                      <div className="space-y-1.5 text-slate-700">
                        {customer.phone && (
                          <p className="flex items-center gap-2 font-mono">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />{' '}
                            {canViewPii ? customer.phone : maskPhone(customer.phone)}
                          </p>
                        )}
                        {customer.altPhones?.map((ap) => (
                          <p key={ap} className="flex items-center gap-2 font-mono text-indigo-700">
                            <Phone className="h-3.5 w-3.5" /> Alt:{' '}
                            {canViewPii ? ap : maskPhone(ap)}
                          </p>
                        ))}
                        {customer.email && (
                          <p className="flex min-w-0 items-center gap-2 break-all">
                            <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" />{' '}
                            <span>{canViewPii ? customer.email : maskEmail(customer.email)}</span>
                          </p>
                        )}
                      </div>
                      {customer.isRegistered && canManageStatus && (
                        <button
                          type="button"
                          onClick={() => handleUpdateProfile({ isActive: !customer.isActive })}
                          className={`mt-2 rounded-xl border px-3 py-1.5 text-[11px] font-semibold ${
                            customer.isActive
                              ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                              : 'border-emerald-200 text-emerald-700 hover:bg-emerald-50'
                          }`}
                        >
                          {customer.isActive ? 'Suspend Login Account' : 'Reactivate Account'}
                        </button>
                      )}
                    </div>

                    <div className="space-y-2 rounded-2xl border border-slate-200 p-4">
                      <p className="font-bold text-slate-900">
                        Known Delivery Addresses ({customer.addresses?.length || 0})
                      </p>
                      {customer.addresses?.length > 0 ? (
                        <div className="max-h-36 space-y-1.5 overflow-y-auto">
                          {customer.addresses.map((addr, idx) => (
                            <p
                              key={idx}
                              className="flex items-start gap-1.5 rounded-xl bg-slate-50 p-2 text-[11px] text-slate-700"
                            >
                              <MapPin className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
                              <span>
                                {addr.street}, {addr.city}
                                {addr.postalCode ? ` - ${addr.postalCode}` : ''}
                              </span>
                            </p>
                          ))}
                        </div>
                      ) : (
                        <p className="text-slate-400">No saved addresses yet.</p>
                      )}
                    </div>
                  </div>

                  {/* Order History */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-slate-900">Order History ({orders.length})</p>
                      <Link
                        to="/admin/orders"
                        onClick={onClose}
                        className="text-[11px] font-semibold text-indigo-600 hover:underline"
                      >
                        Go to Orders &rarr;
                      </Link>
                    </div>
                    {orders.length === 0 ? (
                      <p className="rounded-2xl border border-slate-200 p-6 text-center text-slate-400">
                        No orders placed yet.
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
                        {orders.map((ord) => (
                          <div
                            key={ord._id}
                            className="flex flex-wrap items-center justify-between gap-2 p-3"
                          >
                            <div>
                              <Link
                                to={`/admin/orders?inspect=${encodeURIComponent(ord.orderNumber)}`}
                                onClick={onClose}
                                className="font-mono font-bold text-indigo-700 hover:underline"
                              >
                                {ord.orderNumber}
                              </Link>
                              <p className="text-[11px] text-slate-500">
                                {formatDateTime(ord.createdAt)} · {ord.items?.length || 0}{' '}
                                item(s) · {ord.paymentMethod}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={ord.orderStatus} />
                              <span className="font-bold text-slate-900 tabular-nums">
                                {formatPrice(ord.totalAmount)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {reviews.length > 0 && (
                    <div className="space-y-2">
                      <p className="font-bold text-slate-900">Product Reviews ({reviews.length})</p>
                      <div className="space-y-2">
                        {reviews.map((rev) => (
                          <div
                            key={rev._id}
                            className="rounded-xl border border-slate-200 bg-slate-50 p-3"
                          >
                            <p className="font-semibold text-slate-900">
                              {rev.product?.title || 'Product'} · {rev.rating}★
                            </p>
                            {rev.comment && <p className="mt-1 text-slate-600">{rev.comment}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {tab === 'crm' && (
                <div className="space-y-5">
                  {/* Tags & Risk */}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
                      <p className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                        <Tag className="h-4 w-4 text-indigo-600" /> Customer Tags
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {customer.tags.length === 0 ? (
                          <span className="text-[11px] text-slate-400">No tags assigned.</span>
                        ) : (
                          customer.tags.map((t) => (
                            <span
                              key={t}
                              className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700"
                            >
                              {t}
                              {canEditCustomer && (
                                <button type="button" onClick={() => handleRemoveTag(t)}>
                                  <X className="h-3 w-3" />
                                </button>
                              )}
                            </span>
                          ))
                        )}
                      </div>
                      {canEditCustomer && (
                        <>
                          <div className="flex gap-2">
                            <input
                              value={newTagInput}
                              onChange={(e) => setNewTagInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault();
                                  handleAddTag(newTagInput);
                                }
                              }}
                              placeholder="Add custom tag..."
                              className="min-h-[36px] flex-1 rounded-xl border border-slate-200 px-3"
                            />
                            <button
                              type="button"
                              onClick={() => handleAddTag(newTagInput)}
                              className="rounded-xl bg-slate-900 px-3 font-semibold text-white hover:bg-indigo-600"
                            >
                              <Plus className="h-4 w-4" />
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {TAG_PRESETS.map((preset) => (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => handleAddTag(preset)}
                                className="rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600 hover:bg-indigo-50"
                              >
                                + {preset}
                              </button>
                            ))}
                          </div>
                        </>
                      )}
                    </div>

                    <div className="space-y-3 rounded-2xl border border-slate-200 p-4">
                      <p className="inline-flex items-center gap-1.5 font-bold text-slate-900">
                        <ShieldAlert className="h-4 w-4 text-amber-600" /> Risk &amp; COD Control
                      </p>
                      <div>
                        <label className="mb-1 block font-medium text-slate-600">Risk Level</label>
                        <CustomSelect
                          value={customer.riskLevel}
                          disabled={!canEditCustomer}
                          onChange={(riskLevel) => handleUpdateProfile({ riskLevel })}
                          options={RISK_OPTIONS}
                        />
                      </div>
                      <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <input
                          type="checkbox"
                          disabled={!canEditCustomer}
                          checked={Boolean(customer.codRestricted)}
                          onChange={(e) => handleUpdateProfile({ codRestricted: e.target.checked })}
                        />
                        <span>
                          <span className="block font-semibold text-slate-900">
                            COD Restricted Flag
                          </span>
                          <span className="text-[10px] text-slate-500">
                            Mark staff warning to require advance payment
                          </span>
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Follow-up & Interaction Logger */}
                  {canEditCustomer && (
                    <form
                      onSubmit={handleAddNote}
                      className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4"
                    >
                      <p className="font-bold text-slate-900">Log Call / Follow-up Note</p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block font-medium text-slate-600">Outcome</label>
                          <CustomSelect
                            value={noteOutcome}
                            onChange={setNoteOutcome}
                            options={OUTCOME_OPTIONS}
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-medium text-slate-600">
                            Next Follow-up Date (Optional)
                          </label>
                          <CustomDatePicker
                            value={nextFollowUpAt}
                            onChange={setNextFollowUpAt}
                            placeholder="Optional reminder"
                          />
                        </div>
                      </div>
                      <textarea
                        rows={2}
                        required
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder="Write call summary, customer preference, or follow-up note..."
                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 outline-none focus:border-indigo-500"
                      />
                      <button
                        type="submit"
                        disabled={savingNote}
                        className="rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
                      >
                        {savingNote ? 'Saving...' : 'Save Follow-up Note'}
                      </button>
                    </form>
                  )}

                  {/* Timeline */}
                  <div className="space-y-2">
                    <p className="font-bold text-slate-900">
                      Interaction Timeline ({notes.length})
                    </p>
                    {notes.length === 0 ? (
                      <p className="rounded-2xl border border-slate-200 p-6 text-center text-slate-400">
                        No CRM notes logged yet.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {notes.map((n) => (
                          <div
                            key={n._id}
                            className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3.5"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                                  {n.outcome}
                                </span>
                                <span className="font-semibold text-slate-800">{n.authorName}</span>
                                <span className="text-[11px] text-slate-400">
                                  {formatDateTime(n.createdAt)}
                                </span>
                              </div>
                              <p className="text-slate-700">{n.text}</p>
                              {n.nextFollowUpAt && (
                                <p className="text-[11px] font-semibold text-amber-700">
                                  Follow-up: {formatDate(n.nextFollowUpAt)}
                                </p>
                              )}
                            </div>
                            {canEditCustomer && (
                              <button
                                type="button"
                                onClick={() => handleDeleteNote(n._id)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {tab === 'coupon' && canIssueCoupons && (
                <div className="space-y-4">
                  <form
                    onSubmit={handleIssueVipCoupon}
                    className="space-y-4 rounded-2xl border border-slate-200 p-4"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        Issue Personal VIP Coupon for {customer.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Locked exclusively to this customer&apos;s phone/email (1-time use).
                      </p>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block font-medium text-slate-600">
                          Custom Code (Optional)
                        </label>
                        <input
                          value={vipForm.code}
                          onChange={(e) =>
                            setVipForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))
                          }
                          placeholder="Auto-generate"
                          className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-mono uppercase"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-medium text-slate-600">Type</label>
                        <CustomSelect
                          value={vipForm.discountType}
                          onChange={(discountType) => setVipForm((p) => ({ ...p, discountType }))}
                          options={[
                            { value: 'PERCENTAGE', label: 'Percentage (%)' },
                            { value: 'FIXED', label: 'Fixed Amount (৳)' },
                            { value: 'FREE_SHIPPING', label: 'Free Shipping' },
                          ]}
                        />
                      </div>
                      {vipForm.discountType !== 'FREE_SHIPPING' && (
                        <div>
                          <label className="mb-1 block font-medium text-slate-600">Value</label>
                          <input
                            type="number"
                            min="1"
                            value={vipForm.discountValue}
                            onChange={(e) =>
                              setVipForm((p) => ({ ...p, discountValue: e.target.value }))
                            }
                            className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3 font-semibold"
                          />
                        </div>
                      )}
                      <div>
                        <label className="mb-1 block font-medium text-slate-600">
                          Min Order (৳)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={vipForm.minOrderAmount}
                          onChange={(e) =>
                            setVipForm((p) => ({ ...p, minOrderAmount: e.target.value }))
                          }
                          className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-medium text-slate-600">
                          Valid For (Days)
                        </label>
                        <input
                          type="number"
                          min="1"
                          value={vipForm.validDays}
                          onChange={(e) =>
                            setVipForm((p) => ({ ...p, validDays: e.target.value }))
                          }
                          className="min-h-[38px] w-full rounded-xl border border-slate-200 px-3"
                        />
                      </div>
                      <label className="flex cursor-pointer items-center gap-2 self-end rounded-xl border border-slate-200 px-3 py-2">
                        <input
                          type="checkbox"
                          checked={vipForm.freeShipping}
                          onChange={(e) =>
                            setVipForm((p) => ({ ...p, freeShipping: e.target.checked }))
                          }
                        />
                        <span className="font-semibold text-slate-800">+ Free Delivery</span>
                      </label>
                    </div>

                    <button
                      type="submit"
                      disabled={issuingCoupon}
                      className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-indigo-600 disabled:opacity-50"
                    >
                      <Gift className="h-4 w-4" />
                      {issuingCoupon ? 'Generating...' : 'Generate VIP Coupon'}
                    </button>
                  </form>

                  {issuedCoupon && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                        <div>
                          <p className="font-mono text-sm font-bold text-emerald-950">
                            {issuedCoupon.code}
                          </p>
                          <p className="text-[11px] text-emerald-800">
                            Ready to share · Expires{' '}
                            {formatDate(issuedCoupon.expiresAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(issuedCoupon.code).catch(() => {});
                            toast.success('Copied code');
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-emerald-300 bg-white px-3 py-1.5 font-semibold text-emerald-800"
                        >
                          <Copy className="h-3.5 w-3.5" /> Copy
                        </button>
                        {customer.phone && (
                          <a
                            href={buildWhatsAppLink(
                              customer.phone,
                              `Hi ${customer.name}! As a valued customer at Maison Rose, enjoy your exclusive personal voucher code: ${issuedCoupon.code}`
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 font-semibold text-white"
                          >
                            <MessageCircle className="h-3.5 w-3.5" /> Send on WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
