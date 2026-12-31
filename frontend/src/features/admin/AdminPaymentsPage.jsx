import { useEffect, useState } from 'react';
import {
  CreditCard,
  Banknote,
  Landmark,
  Smartphone,
  Pencil,
  Check,
  X,
  KeyRound,
  Copy,
  Eye,
  EyeOff,
  PlugZap,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { paymentApi } from '../../api/payment.api';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { CustomSelect } from '../../components/common/FormControls';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';

const ICON_MAP = {
  cod: Banknote,
  sslcommerz: CreditCard,
  bkash: Smartphone,
  nagad: Smartphone,
  bank: Landmark,
};

const ONLINE_GATEWAY_IDS = ['sslcommerz', 'bkash', 'nagad'];

const emptyFormFor = (gwId, cfg) => {
  if (gwId === 'sslcommerz') {
    return { mode: cfg?.mode || 'SANDBOX', storeId: cfg?.storeId || '', storePasswd: '' };
  }
  if (gwId === 'bkash') {
    return {
      mode: cfg?.mode || 'SANDBOX',
      appKey: cfg?.appKey || '',
      appSecret: '',
      username: cfg?.username || '',
      password: '',
    };
  }
  if (gwId === 'nagad') {
    return {
      mode: cfg?.mode || 'SANDBOX',
      merchantId: cfg?.merchantId || '',
      publicKey: '',
      privateKey: '',
    };
  }
  return { mode: 'SANDBOX' };
};

export function AdminPaymentsPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canManagePayments = hasPermission(currentUser, 'settings.payments');
  const { paymentGateways, toggleGateway, updateGateway } = useAdminMockStore();
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({ name: '', description: '' });

  const [configs, setConfigs] = useState(null);
  const [openSetupId, setOpenSetupId] = useState('');
  const [credForm, setCredForm] = useState({});
  const [showSecrets, setShowSecrets] = useState({});
  const [savingId, setSavingId] = useState('');
  const [testingId, setTestingId] = useState('');
  const [copiedKey, setCopiedKey] = useState('');

  const loadConfigs = async () => {
    try {
      const data = await paymentApi.getAdminConfigs();
      setConfigs(data);
    } catch {
      // ignore if user lacks settings.manage
    }
  };

  useEffect(() => {
    if (canManagePayments) {
      loadConfigs();
    }
  }, [canManagePayments]);

  const startEdit = (gw) => {
    setEditingId(gw.id);
    setEditForm({ name: gw.name || '', description: gw.description || '' });
  };

  const saveEdit = (id) => {
    if (!editForm.name.trim()) {
      toast.error('Payment method title cannot be empty');
      return;
    }
    updateGateway(id, {
      name: editForm.name.trim(),
      description: editForm.description.trim(),
    });
    toast.success('Payment method updated');
    setEditingId(null);
  };

  const toggleSetup = (gwId) => {
    if (openSetupId === gwId) {
      setOpenSetupId('');
      return;
    }
    setOpenSetupId(gwId);
    setCredForm(emptyFormFor(gwId, configs?.[gwId]));
    setShowSecrets({});
  };

  const handleSaveCreds = async (gwId) => {
    setSavingId(gwId);
    try {
      const res = await paymentApi.saveAdminConfig(gwId, credForm);
      setConfigs(res.data);
      updateGateway(gwId, { mode: credForm.mode });
      setCredForm(emptyFormFor(gwId, res.data?.[gwId]));
      toast.success(res.message || `${gwId.toUpperCase()} credentials saved securely`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save credentials');
    } finally {
      setSavingId('');
    }
  };

  const handleClearCreds = async (gwId) => {
    setSavingId(gwId);
    try {
      const res = await paymentApi.saveAdminConfig(gwId, { mode: 'SANDBOX', clearSecrets: true });
      setConfigs(res.data);
      setCredForm(emptyFormFor(gwId, res.data?.[gwId]));
      toast.success(`${gwId.toUpperCase()} saved keys cleared`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not clear keys');
    } finally {
      setSavingId('');
    }
  };

  const handleTest = async (gwId) => {
    setTestingId(gwId);
    try {
      const res = await paymentApi.testAdminConfig(gwId);
      toast.success(res.message || 'Connection successful!');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Connection test failed');
    } finally {
      setTestingId('');
    }
  };

  const copyText = (key, value) => {
    navigator.clipboard?.writeText(value).then(() => {
      setCopiedKey(key);
      toast.success('Copied URL');
      setTimeout(() => setCopiedKey(''), 1800);
    });
  };

  const toggleReveal = (field) => setShowSecrets((s) => ({ ...s, [field]: !s[field] }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Payment Gateways</h1>
          <p className="text-xs text-slate-500">
            Configure SSLCommerz, bKash Direct, Nagad Direct, Bank Transfer &amp; COD directly from here — credentials are AES-256-GCM encrypted in the database.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700">
          <ShieldCheck className="h-3.5 w-3.5" /> Encrypted at rest
        </span>
      </div>

      <div className="space-y-4">
        {paymentGateways.map((gw) => {
          const Icon = ICON_MAP[gw.id] || CreditCard;
          const isEditing = editingId === gw.id;
          const isOnline = ONLINE_GATEWAY_IDS.includes(gw.id);
          const cfg = isOnline ? configs?.[gw.id] : null;
          const isSetupOpen = openSetupId === gw.id;

          return (
            <div key={gw.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="p-4 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Icon className="h-5 w-5" />
                    </span>

                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="max-w-lg space-y-2.5 text-xs">
                          <div>
                            <label className="mb-1 block font-semibold text-slate-700">Checkout Title</label>
                            <input
                              value={editForm.name}
                              onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                              className="w-full rounded-xl border border-slate-200 px-3 py-2 font-semibold text-slate-900 outline-none focus:border-indigo-500"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block font-semibold text-slate-700">Checkout Subtitle</label>
                            <input
                              value={editForm.description}
                              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-slate-700 outline-none focus:border-indigo-500"
                            />
                          </div>
                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => saveEdit(gw.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-indigo-600"
                            >
                              <Check className="h-3.5 w-3.5" /> Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-600 hover:bg-slate-50"
                            >
                              <X className="h-3.5 w-3.5" /> Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-slate-900">{gw.name}</h3>
                            <StatusBadge status={gw.enabled ? 'ACTIVE' : 'INACTIVE'} />
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                              {cfg?.mode || gw.mode}
                            </span>
                            {isOnline && cfg && (
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                  cfg.configured
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                {cfg.configured ? `READY (${cfg.source})` : 'NEEDS SETUP'}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-xs text-slate-500">{gw.description}</p>
                        </>
                      )}
                    </div>
                  </div>

                  {canManagePayments && (
                    <div className="flex flex-wrap items-center gap-2">
                      {isOnline && (
                        <button
                          type="button"
                          onClick={() => toggleSetup(gw.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                            isSetupOpen
                              ? 'border-indigo-300 bg-indigo-50 text-indigo-700'
                              : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                          {isSetupOpen ? 'Close Setup' : 'Configure API'}
                        </button>
                      )}
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={() => startEdit(gw)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          toggleGateway(gw.id);
                          toast.success(`${gw.name} ${gw.enabled ? 'disabled' : 'enabled'}`);
                        }}
                        className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                          gw.enabled
                            ? 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                            : 'bg-slate-900 text-white hover:bg-indigo-600'
                        }`}
                      >
                        {gw.enabled ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {canManagePayments && isOnline && isSetupOpen && (
                <div className="border-t border-slate-200 bg-slate-50/70 p-4 sm:p-6">
                  <div className="grid gap-6 lg:grid-cols-12">
                    {/* Credential Form */}
                    <div className="min-w-0 space-y-4 text-xs lg:col-span-7">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          {gw.id.toUpperCase()} API Credentials
                        </h4>
                        <div className="flex items-center gap-2">
                          <span className="text-slate-600">Environment:</span>
                          <CustomSelect
                            value={credForm.mode || 'SANDBOX'}
                            className="w-32"
                            onChange={(mode) => setCredForm({ ...credForm, mode })}
                            options={[
                              { value: 'SANDBOX', label: 'SANDBOX' },
                              { value: 'LIVE', label: 'LIVE' },
                            ]}
                          />
                        </div>
                      </div>

                      {gw.id === 'sslcommerz' && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Field
                            label="Store ID"
                            value={credForm.storeId || ''}
                            onChange={(v) => setCredForm({ ...credForm, storeId: v })}
                            placeholder="your_store_id"
                          />
                          <SecretField
                            label="Store Password"
                            saved={cfg?.hasStorePasswd}
                            maskedHint={cfg?.storePasswdMasked}
                            value={credForm.storePasswd || ''}
                            show={showSecrets.storePasswd}
                            onToggleShow={() => toggleReveal('storePasswd')}
                            onChange={(v) => setCredForm({ ...credForm, storePasswd: v })}
                            placeholder="Enter store password"
                          />
                        </div>
                      )}

                      {gw.id === 'bkash' && (
                        <div className="grid gap-3 sm:grid-cols-2">
                          <Field
                            label="App Key"
                            value={credForm.appKey || ''}
                            onChange={(v) => setCredForm({ ...credForm, appKey: v })}
                            placeholder="bKash App Key"
                          />
                          <SecretField
                            label="App Secret"
                            saved={cfg?.hasAppSecret}
                            maskedHint={cfg?.appSecretMasked}
                            value={credForm.appSecret || ''}
                            show={showSecrets.appSecret}
                            onToggleShow={() => toggleReveal('appSecret')}
                            onChange={(v) => setCredForm({ ...credForm, appSecret: v })}
                            placeholder="Enter App Secret"
                          />
                          <Field
                            label="Merchant Username"
                            value={credForm.username || ''}
                            onChange={(v) => setCredForm({ ...credForm, username: v })}
                            placeholder="bKash Username"
                          />
                          <SecretField
                            label="Merchant Password"
                            saved={cfg?.hasPassword}
                            maskedHint={cfg?.passwordMasked}
                            value={credForm.password || ''}
                            show={showSecrets.password}
                            onToggleShow={() => toggleReveal('password')}
                            onChange={(v) => setCredForm({ ...credForm, password: v })}
                            placeholder="Enter Password"
                          />
                        </div>
                      )}

                      {gw.id === 'nagad' && (
                        <div className="space-y-3">
                          <Field
                            label="Merchant ID"
                            value={credForm.merchantId || ''}
                            onChange={(v) => setCredForm({ ...credForm, merchantId: v })}
                            placeholder="683002007104225"
                          />
                          <div>
                            <label className="mb-1 flex items-center justify-between font-semibold text-slate-700">
                              <span>Nagad Public Key (PEM or base64)</span>
                              {cfg?.hasPublicKey && <span className="text-[10px] text-emerald-700">Saved ✓</span>}
                            </label>
                            <textarea
                              rows={3}
                              value={credForm.publicKey || ''}
                              onChange={(e) => setCredForm({ ...credForm, publicKey: e.target.value })}
                              placeholder={cfg?.hasPublicKey ? 'Leave blank to keep saved public key' : 'Paste Nagad Public Key'}
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-[11px] outline-none focus:border-indigo-500"
                            />
                          </div>
                          <div>
                            <label className="mb-1 flex items-center justify-between font-semibold text-slate-700">
                              <span>Merchant Private Key (PEM or base64)</span>
                              {cfg?.hasPrivateKey && <span className="text-[10px] text-emerald-700">Saved ✓</span>}
                            </label>
                            <textarea
                              rows={3}
                              value={credForm.privateKey || ''}
                              onChange={(e) => setCredForm({ ...credForm, privateKey: e.target.value })}
                              placeholder={cfg?.hasPrivateKey ? 'Leave blank to keep saved private key' : 'Paste Merchant Private Key'}
                              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 font-mono text-[11px] outline-none focus:border-indigo-500"
                            />
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-2 pt-2">
                        <button
                          type="button"
                          disabled={savingId === gw.id}
                          onClick={() => handleSaveCreds(gw.id)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-indigo-600 disabled:opacity-60"
                        >
                          <Check className="h-3.5 w-3.5" />
                          {savingId === gw.id ? 'Saving...' : 'Save Credentials'}
                        </button>
                        <button
                          type="button"
                          disabled={testingId === gw.id}
                          onClick={() => handleTest(gw.id)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-indigo-200 bg-white px-4 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 disabled:opacity-60"
                        >
                          <PlugZap className="h-3.5 w-3.5" />
                          {testingId === gw.id ? 'Testing...' : 'Test Connection'}
                        </button>
                        {cfg?.source === 'UI' && (
                          <button
                            type="button"
                            disabled={savingId === gw.id}
                            onClick={() => handleClearCreds(gw.id)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Clear Keys
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Callback URLs */}
                    <div className="min-w-0 space-y-2.5 text-xs lg:col-span-5">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                        Callback / Webhook URLs
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Paste these URLs into your {gw.id.toUpperCase()} merchant portal settings:
                      </p>
                      <div className="space-y-2">
                        {Object.entries(cfg?.callbacks || {}).map(([label, url]) => (
                          <div key={label} className="rounded-xl border border-slate-200 bg-white p-2.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              {label.replace(/([A-Z])/g, ' $1')}
                            </p>
                            <div className="mt-1 flex items-center gap-2">
                              <code className="min-w-0 flex-1 truncate font-mono text-[11px] text-slate-700">
                                {url}
                              </code>
                              <button
                                type="button"
                                onClick={() => copyText(`${gw.id}-${label}`, url)}
                                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-slate-700 hover:bg-slate-50"
                              >
                                {copiedKey === `${gw.id}-${label}` ? (
                                  <Check className="h-3 w-3 text-emerald-600" />
                                ) : (
                                  <Copy className="h-3 w-3" />
                                )}
                                {copiedKey === `${gw.id}-${label}` ? 'Copied' : 'Copy'}
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Field({ label, value, onChange, placeholder }) {
  return (
    <div>
      <label className="mb-1 block font-semibold text-slate-700">{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 outline-none focus:border-indigo-500"
      />
    </div>
  );
}

function SecretField({ label, saved, maskedHint, value, show, onToggleShow, onChange, placeholder }) {
  return (
    <div>
      <label className="mb-1 flex items-center justify-between font-semibold text-slate-700">
        <span>{label}</span>
        {saved && <span className="text-[10px] font-normal text-emerald-700">Saved ({maskedHint})</span>}
      </label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={saved ? 'Leave blank to keep saved value' : placeholder}
          className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-9 text-xs text-slate-900 outline-none focus:border-indigo-500"
        />
        <button
          type="button"
          onClick={onToggleShow}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
          aria-label="Toggle visibility"
        >
          {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        </button>
      </div>
    </div>
  );
}
