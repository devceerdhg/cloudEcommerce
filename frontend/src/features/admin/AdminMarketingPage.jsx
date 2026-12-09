import { Zap, Award } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAdminMockStore } from '../../store/adminMockStore';
import { StatusBadge } from '../../components/admin/StatusBadge';

export function AdminMarketingPage() {
  const { flashSales, loyaltyConfig, toggleFlashSale, updateLoyaltyConfig } = useAdminMockStore();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Flash Sales &amp; Loyalty Engine
        </h1>
        <p className="text-xs text-slate-500">
          Schedule flash campaigns, loyalty points conversion rules, and referral rewards
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Flash Sales */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Zap className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900">Scheduled Flash Campaigns</h2>
          </div>
          <div className="mt-4 space-y-3">
            {flashSales.map((fs) => (
              <div
                key={fs.id}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{fs.title}</span>
                    <StatusBadge status={fs.active ? 'ACTIVE' : 'INACTIVE'} />
                  </div>
                  <p className="mt-1 text-slate-500">
                    {fs.discountText} · Ends {fs.endsAt}
                  </p>
                </div>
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
              </div>
            ))}
          </div>
        </div>

        {/* Loyalty & Referral */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-6">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Award className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">Loyalty Points &amp; Referral Rules</h2>
          </div>

          <div className="mt-4 space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Points Earned per ৳100
                </label>
                <input
                  type="number"
                  value={loyaltyConfig.pointsPer100Bdt}
                  onChange={(e) =>
                    updateLoyaltyConfig({ pointsPer100Bdt: Number(e.target.value || 0) })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Referral Bonus (৳)
                </label>
                <input
                  type="number"
                  value={loyaltyConfig.referralBonusBdt}
                  onChange={(e) =>
                    updateLoyaltyConfig({ referralBonusBdt: Number(e.target.value || 0) })
                  }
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
                onChange={(e) =>
                  updateLoyaltyConfig({ abandonedCartAutoEmail: e.target.checked })
                }
              />
              Auto-send Abandoned Cart Recovery Emails after 2 hours
            </label>

            <button
              type="button"
              onClick={() => toast.success('Loyalty & automation preferences saved')}
              className="rounded-xl bg-slate-900 px-5 py-2 font-semibold text-white hover:bg-indigo-600"
            >
              Save Rules
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
