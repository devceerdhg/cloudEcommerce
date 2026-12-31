import { useEffect, useState } from 'react';
import { Zap, Award, Gift, BellRing, Rss, Copy, Check, ExternalLink, Send } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../api/axios';
import { useAdminMockStore } from '../../store/adminMockStore';
import { StatusBadge } from '../../components/admin/StatusBadge';
import { formatPrice } from '../../utils/formatPrice';
import { useAuthStore } from '../../store/authStore';
import { hasPermission } from '../../utils/permissions';

export function AdminMarketingPage() {
  const currentUser = useAuthStore((s) => s.user);
  const canManageLoyaltyFeeds = hasPermission(currentUser, 'loyalty_feeds.manage');
  const { flashSales, loyaltyConfig, toggleFlashSale, updateLoyaltyConfig } = useAdminMockStore();

  // Gift Cards state
  const [giftCards, setGiftCards] = useState([]);
  const [cardBalance, setCardBalance] = useState('500');
  const [cardRecipient, setCardRecipient] = useState('');
  const [cardEmail, setCardEmail] = useState('');
  const [creatingCard, setCreatingCard] = useState(false);

  // Back-in-Stock Alerts state
  const [alerts, setAlerts] = useState([]);
  const [notifyingProductId, setNotifyingProductId] = useState('');

  // Copy state
  const [copiedKey, setCopiedKey] = useState('');

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const feeds = [
    { id: 'sitemap', label: 'XML Sitemap (Google Search Console)', url: `${origin}/api/v1/seo/sitemap.xml` },
    { id: 'google', label: 'Google Merchant Center Feed (XML)', url: `${origin}/api/v1/seo/feed/google.xml` },
    { id: 'facebook', label: 'Meta / Facebook Catalog Feed (CSV)', url: `${origin}/api/v1/seo/feed/facebook.csv` },
  ];

  const loadGiftCards = async () => {
    try {
      const { data } = await apiClient.get('/loyalty/admin/gift-cards');
      setGiftCards(data.data?.giftCards || []);
    } catch {
      // ignore if lacking permission
    }
  };

  const loadStockAlerts = async () => {
    try {
      const { data } = await apiClient.get('/stock-alerts/admin');
      setAlerts(data.data?.alerts || []);
    } catch {
      // ignore if lacking permission
    }
  };

  useEffect(() => {
    if (canManageLoyaltyFeeds) {
      loadGiftCards();
      loadStockAlerts();
    }
  }, [canManageLoyaltyFeeds]);

  const handleCreateGiftCard = async (e) => {
    e.preventDefault();
    const amount = Number(cardBalance);
    if (!amount || amount < 1) {
      toast.error('Enter a valid balance amount');
      return;
    }
    setCreatingCard(true);
    try {
      const { data } = await apiClient.post('/loyalty/admin/gift-cards', {
        initialBalance: amount,
        recipientName: cardRecipient.trim(),
        recipientEmail: cardEmail.trim(),
      });
      toast.success(`Issued gift card ${data.data?.giftCard?.code}`);
      setCardRecipient('');
      setCardEmail('');
      await loadGiftCards();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not issue gift card');
    } finally {
      setCreatingCard(false);
    }
  };

  const handleNotifyProduct = async (productId) => {
    setNotifyingProductId(productId);
    try {
      const { data } = await apiClient.post(`/stock-alerts/admin/notify/${productId}`);
      toast.success(data.message || 'Customers notified');
      await loadStockAlerts();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send alerts');
    } finally {
      setNotifyingProductId('');
    }
  };

  const copyText = (key, text) => {
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedKey(key);
      toast.success('Copied to clipboard');
      setTimeout(() => setCopiedKey(''), 1800);
    });
  };

  const pendingAlerts = alerts.filter((a) => a.status === 'PENDING');
  const groupedAlerts = Object.values(
    pendingAlerts.reduce((acc, alert) => {
      const pid = alert.product?._id || alert.product;
      if (!pid) return acc;
      if (!acc[pid]) {
        acc[pid] = {
          productId: pid,
          name: alert.product?.name || 'Product',
          stock: alert.product?.stock ?? 0,
          count: 0,
        };
      }
      acc[pid].count += 1;
      return acc;
    }, {})
  );

  return (
    <div className="min-w-0 space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Flash Sales, Loyalty &amp; Growth Tools
        </h1>
        <p className="text-xs text-slate-500">
          Manage flash campaigns, loyalty rules, gift cards, back-in-stock alerts, and Google/Meta catalog feeds
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Flash Sales */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Zap className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900">Scheduled Flash Campaigns</h2>
          </div>
          <div className="mt-4 space-y-3">
            {flashSales.map((fs) => (
              <div
                key={fs.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900">{fs.title}</span>
                    <StatusBadge status={fs.active ? 'ACTIVE' : 'INACTIVE'} />
                  </div>
                  <p className="mt-1 text-slate-500">
                    {fs.discountText} · Ends {fs.endsAt}
                  </p>
                </div>
                {canManageLoyaltyFeeds && (
                  <button
                    type="button"
                    onClick={() => {
                      toggleFlashSale(fs.id);
                      toast.success('Flash sale status updated');
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    {fs.active ? 'Pause' : 'Activate'}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Loyalty & Referral */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Award className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">Loyalty Points &amp; Referral Rules</h2>
          </div>

          <div className="mt-4 space-y-4 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Points Earned per ৳100</label>
                <input
                  type="number"
                  value={loyaltyConfig.pointsPer100Bdt}
                  onChange={(e) => updateLoyaltyConfig({ pointsPer100Bdt: Number(e.target.value || 0) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Referral Bonus (৳)</label>
                <input
                  type="number"
                  value={loyaltyConfig.referralBonusBdt}
                  onChange={(e) => updateLoyaltyConfig({ referralBonusBdt: Number(e.target.value || 0) })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={loyaltyConfig.enabled}
                onChange={(e) => updateLoyaltyConfig({ enabled: e.target.checked })}
              />
              Enable Customer Loyalty Points Program
            </label>

            <label className="flex items-center gap-2.5 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={loyaltyConfig.abandonedCartAutoEmail}
                onChange={(e) => updateLoyaltyConfig({ abandonedCartAutoEmail: e.target.checked })}
              />
              Auto-send Abandoned Cart Recovery Emails after 2 hours
            </label>

            {canManageLoyaltyFeeds && (
              <button
                type="button"
                onClick={() => toast.success('Loyalty & automation preferences saved')}
                className="rounded-xl bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-indigo-600"
              >
                Save Rules
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Gift Cards & Store Credit */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
          <Gift className="h-4 w-4 text-rose-600" />
          <h2 className="text-sm font-bold text-slate-900">Gift Cards (Redeemable to Store Credit)</h2>
        </div>

        {canManageLoyaltyFeeds && (
          <form onSubmit={handleCreateGiftCard} className="mt-4 grid gap-3 text-xs sm:grid-cols-4">
            <input
              type="number"
              min="1"
              value={cardBalance}
              onChange={(e) => setCardBalance(e.target.value)}
              placeholder="Amount (BDT)"
              className="rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
            />
            <input
              type="text"
              value={cardRecipient}
              onChange={(e) => setCardRecipient(e.target.value)}
              placeholder="Recipient Name (optional)"
              className="rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
            />
            <input
              type="email"
              value={cardEmail}
              onChange={(e) => setCardEmail(e.target.value)}
              placeholder="Recipient Email (optional)"
              className="rounded-xl border border-slate-200 px-3 py-2 outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              disabled={creatingCard}
              className="rounded-xl bg-slate-900 px-4 py-2 font-semibold text-white hover:bg-indigo-600 disabled:opacity-60"
            >
              {creatingCard ? 'Issuing...' : 'Issue Gift Card'}
            </button>
          </form>
        )}

        <div className="mt-4 space-y-2 text-xs">
          {giftCards.length === 0 ? (
            <p className="text-slate-400">No gift cards issued yet.</p>
          ) : (
            giftCards.slice(0, 12).map((card) => (
              <div
                key={card._id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <code className="rounded-lg bg-white px-2.5 py-1 font-mono font-bold text-slate-900">
                    {card.code}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText(`gc-${card._id}`, card.code)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900"
                  >
                    {copiedKey === `gc-${card._id}` ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    Copy
                  </button>
                  {card.recipientName && <span className="text-slate-500">{card.recipientName}</span>}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <span className="font-semibold text-slate-900">
                    {formatPrice(card.balance)} / {formatPrice(card.initialBalance)}
                  </span>
                  <StatusBadge status={card.balance > 0 && card.isActive ? 'ACTIVE' : 'INACTIVE'} />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Back-in-Stock Alerts */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <BellRing className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">Back-in-Stock Alerts</h2>
            </div>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600">
              {pendingAlerts.length} pending
            </span>
          </div>

          <div className="mt-4 space-y-2.5 text-xs">
            {groupedAlerts.length === 0 ? (
              <p className="text-slate-400">No pending restock requests right now.</p>
            ) : (
              groupedAlerts.map((group) => (
                <div
                  key={group.productId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3"
                >
                  <div>
                    <p className="font-bold text-slate-900">{group.name}</p>
                    <p className="text-[11px] text-slate-500">
                      {group.count} waiting · Current stock: {group.stock}
                    </p>
                  </div>
                  {canManageLoyaltyFeeds && (
                    <button
                      type="button"
                      disabled={notifyingProductId === group.productId}
                      onClick={() => handleNotifyProduct(group.productId)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {notifyingProductId === group.productId ? 'Sending...' : 'Notify All'}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* SEO Sitemap & Product Feeds */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Rss className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">SEO Sitemap &amp; Catalog Feeds</h2>
          </div>

          <div className="mt-4 space-y-2.5 text-xs">
            {feeds.map((feed) => (
              <div key={feed.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <p className="font-semibold text-slate-900">{feed.label}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-2 sm:flex-nowrap">
                  <code className="min-w-0 w-full truncate rounded bg-white px-2.5 py-1.5 font-mono text-[11px] text-slate-600 sm:w-auto sm:flex-1">
                    {feed.url}
                  </code>
                  <button
                    type="button"
                    onClick={() => copyText(feed.id, feed.url)}
                    className="inline-flex min-h-[36px] flex-1 shrink-0 items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 sm:flex-none"
                  >
                    {copiedKey === feed.id ? <Check className="h-3 w-3 text-emerald-600" /> : <Copy className="h-3 w-3" />}
                    Copy
                  </button>
                  <a
                    href={feed.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[36px] min-w-[36px] shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                    title="Open feed"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
