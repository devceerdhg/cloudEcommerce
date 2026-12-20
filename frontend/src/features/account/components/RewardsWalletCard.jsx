import { useEffect, useState } from 'react';
import { Gift, Sparkles, Wallet } from 'lucide-react';
import toast from 'react-hot-toast';
import { apiClient } from '../../../api/axios';
import { formatPrice } from '../../../utils/formatPrice';
import { useTranslation } from '../../../store/i18nStore';

export function RewardsWalletCard() {
  const { t } = useTranslation();
  const [wallet, setWallet] = useState(null);
  const [code, setCode] = useState('');
  const [redeeming, setRedeeming] = useState(false);

  const loadWallet = async () => {
    try {
      const { data } = await apiClient.get('/loyalty/me');
      setWallet(data.data);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const onRedeem = async (e) => {
    e.preventDefault();
    if (!code.trim()) return;
    setRedeeming(true);
    try {
      const { data } = await apiClient.post('/loyalty/gift-cards/redeem', { code: code.trim() });
      toast.success(data.message || 'Gift card redeemed!');
      setCode('');
      await loadWallet();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not redeem gift card');
    } finally {
      setRedeeming(false);
    }
  };

  if (!wallet) return null;

  return (
    <div className="rounded-3xl border border-line bg-white p-5 sm:p-6">
      <div className="flex items-center gap-2 border-b border-line pb-3">
        <Sparkles className="h-4 w-4 text-rose-brand" />
        <h3 className="font-serif text-lg font-semibold text-ink">{t('loyalty.title')}</h3>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-canvas p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-ink-muted">
            {t('loyalty.points')}
          </p>
          <p className="mt-1 font-serif text-2xl font-bold text-ink">{wallet.loyaltyPoints}</p>
          <p className="mt-0.5 text-[11px] text-ink-muted">
            Earn {wallet.rules?.pointsPer100Bdt ?? 1} pt per ৳100 spent
          </p>
        </div>

        <div className="rounded-2xl border border-line bg-rose-tint/40 p-4">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-brand">
            <Wallet className="h-3.5 w-3.5" />
            {t('loyalty.credit')}
          </div>
          <p className="mt-1 font-serif text-2xl font-bold text-ink">
            {formatPrice(wallet.storeCredit)}
          </p>
          <p className="mt-0.5 text-[11px] text-ink-muted">Available wallet balance</p>
        </div>
      </div>

      <form onSubmit={onRedeem} className="mt-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Gift className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="MR-XXXX-XXXX-XXXX"
            className="min-h-[42px] w-full rounded-xl border border-line bg-canvas pl-10 pr-4 font-mono text-xs text-ink outline-none focus:border-rose-brand"
          />
        </div>
        <button
          type="submit"
          disabled={redeeming || !code.trim()}
          className="min-h-[42px] rounded-full bg-ink px-5 text-xs font-semibold uppercase tracking-[0.12em] text-canvas transition hover:bg-rose-brand disabled:opacity-60"
        >
          {redeeming ? 'Redeeming...' : t('loyalty.redeemCard')}
        </button>
      </form>
    </div>
  );
}
