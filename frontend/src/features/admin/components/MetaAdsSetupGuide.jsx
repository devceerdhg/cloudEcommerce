import { useState } from 'react';
import { BookOpen, CheckSquare, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

const STEPS = [
  {
    num: '1',
    title: 'Meta App তৈরি ও Marketing API যোগ করুন',
    subtitle: 'developers.facebook.com/apps',
    link: 'https://developers.facebook.com/apps/',
    linkLabel: 'Open Meta Developers',
    points: [
      'Meta for Developers-এ গিয়ে "Create App" → Use case হিসেবে "Other" → App Type "Business" সিলেক্ট করুন।',
      'App ড্যাশবোর্ডে "Add Product" থেকে "Marketing API" সেটআপ করুন (নিজের অ্যাড অ্যাকাউন্টের জন্য App Review লাগবে না)।',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">Meta for Developers · My Apps</span>
          <span className="rounded bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
            + Create App
          </span>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-blue-300 bg-blue-50/70 p-2">
            <p className="font-semibold text-blue-800">Business Type</p>
            <p className="text-[10px] text-slate-500">Manage Ads &amp; Business Assets</p>
          </div>
          <div className="rounded-lg border border-emerald-300 bg-emerald-50/70 p-2">
            <p className="font-semibold text-emerald-800">Marketing API ✓</p>
            <p className="text-[10px] text-slate-500">Product Added to App</p>
          </div>
        </div>
      </div>
    ),
  },
  {
    num: '2',
    title: 'System User তৈরি ও Assets অ্যাসাইন করুন',
    subtitle: 'business.facebook.com/settings/system-users',
    link: 'https://business.facebook.com/settings/system-users',
    linkLabel: 'Open System Users',
    points: [
      'Business Settings → Users → System Users-এ গিয়ে "Add" ক্লিক করে একটি "Admin" System User তৈরি করুন।',
      '"Assign Assets"-এ ক্লিক করে আপনার Ad Account (Full Control) এবং Facebook Page সিলেক্ট করে Save করুন।',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">Business Settings → System Users</span>
          <span className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
            Assign Assets
          </span>
        </div>
        <div className="mt-2.5 space-y-1.5">
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
            <span className="font-medium text-slate-700">Ad Accounts → Your Store Ad Acc</span>
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              Full Control
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
            <span className="font-medium text-slate-700">Pages → Your Store FB Page</span>
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              Full Control
            </span>
          </div>
        </div>
      </div>
    ),
  },
  {
    num: '3',
    title: 'Permanent Access Token জেনারেট করুন',
    subtitle: 'Never Expiring Token + 3 Permissions',
    link: 'https://business.facebook.com/settings/system-users',
    linkLabel: 'Generate Token',
    points: [
      'System User-এর "Generate New Token" বাটনে ক্লিক করে Step 1-এ বানানো App সিলেক্ট করুন।',
      'Token Expiration-এ "Never" দিন এবং ads_read, ads_management ও business_management টিক দিয়ে Token (EAA...) কপি করুন।',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">Generate New Token</span>
          <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
            Expiration: Never
          </span>
        </div>
        <div className="mt-2 space-y-1">
          {['ads_read', 'ads_management', 'business_management'].map((perm) => (
            <div key={perm} className="flex items-center gap-1.5 text-slate-700">
              <CheckSquare className="h-3.5 w-3.5 text-indigo-600" />
              <code className="font-mono text-[10px]">{perm}</code>
            </div>
          ))}
        </div>
        <div className="mt-2 rounded border border-slate-200 bg-white px-2 py-1 font-mono text-[10px] text-slate-500">
          EAAQx7...9zK2 (Copy Token)
        </div>
      </div>
    ),
  },
  {
    num: '4',
    title: 'এখানে পেস্ট করে Auto-Discover করুন',
    subtitle: 'Auto-fill Ad Account ID & Page ID',
    link: 'https://business.facebook.com/events_manager2',
    linkLabel: 'Open Events Manager (Pixel ID)',
    points: [
      'উপরের "System User Permanent Access Token" ঘরে টোকেনটি পেস্ট করে "Test & Discover Accounts" ক্লিক করুন।',
      'আপনার সব Ad Account ও Page নিচে চলে আসবে—ক্লিক করে সিলেক্ট করুন, Pixel ID দিন এবং "Save Settings" চাপুন।',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">Discovered Assets</span>
          <span className="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
            Connected ✓
          </span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <span className="rounded-lg border border-indigo-300 bg-indigo-50 px-2 py-1 font-mono text-[10px] font-semibold text-indigo-700">
            act_1029384756 · USD
          </span>
          <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-[10px] text-slate-600">
            Page: 1098273645
          </span>
        </div>
      </div>
    ),
  },
];

export function MetaAdsSetupGuide({ defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
            <BookOpen className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-semibold text-slate-900 sm:text-sm">
              Step-by-Step Setup Tutorial (কিভাবে Token ও Ad Account পাবেন)
            </p>
            <p className="text-[11px] text-slate-500">
              Meta Developers ও Business Manager থেকে কানেক্ট করার ৪টি সহজ ধাপ
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">
          {open ? 'Hide Guide' : 'Show Guide'}
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </span>
      </button>

      {open && (
        <div className="mt-4 grid gap-3.5 md:grid-cols-2">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                      {step.num}
                    </span>
                    <div>
                      <h3 className="text-xs font-semibold text-slate-900 sm:text-sm">
                        {step.title}
                      </h3>
                      <p className="font-mono text-[10px] text-slate-400">{step.subtitle}</p>
                    </div>
                  </div>
                  <a
                    href={step.link}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 px-2 py-1 text-[10px] font-semibold text-indigo-600 hover:bg-indigo-50"
                  >
                    {step.linkLabel}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>

                <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                  {step.points.map((pt, i) => (
                    <li key={i} className="flex items-start gap-1.5 leading-relaxed">
                      <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-3.5">{step.mockup}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
