import { useState } from 'react';
import { BookOpen, CheckSquare, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

const STEPS = [
  {
    num: '1',
    title: 'Meta App তৈরি ও Marketing API যোগ করুন',
    subtitle: 'developers.facebook.com → My Apps → Create App',
    link: 'https://developers.facebook.com/',
    linkLabel: 'Open Meta Developers',
    points: [
      'developers.facebook.com-এ গিয়ে My Apps → Create App ক্লিক করুন।',
      'Use Case: "Manage business integrations" বা "Other" → App Type: "Business" সিলেক্ট করে App তৈরি করুন।',
      'App Dashboard → Add Product → "Marketing API" → "Set Up" ক্লিক করুন।',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">My Apps → Create App</span>
          <span className="rounded bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
            Business App
          </span>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-blue-300 bg-blue-50/70 p-2">
            <p className="font-semibold text-blue-800">Manage business integrations</p>
            <p className="text-[10px] text-slate-500">or Other → Business</p>
          </div>
          <div className="rounded-lg border border-emerald-300 bg-emerald-50/70 p-2">
            <p className="font-semibold text-emerald-800">Marketing API ✓</p>
            <p className="text-[10px] text-slate-500">Add Product → Set Up</p>
          </div>
        </div>
      </div>
    ),
  },
  {
    num: '2',
    title: 'System User তৈরি ও Assets অ্যাসাইন করুন',
    subtitle: 'business.facebook.com → Business Settings → System Users',
    link: 'https://business.facebook.com/',
    linkLabel: 'Open Business Manager',
    points: [
      'business.facebook.com → Business Settings → Users → System Users → Add ক্লিক করে Role: "Admin" দিয়ে ইউজার তৈরি করুন।',
      '"Assign Assets"-এ ক্লিক করে আপনার Ad Account (Full Control) ও Facebook Page অ্যাসাইন করুন।',
      'ভালো Rate Limit-এর জন্য Security Center থেকে Business Verification সম্পন্ন রাখা উত্তম।',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">Business Settings → System Users</span>
          <span className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
            Role: Admin
          </span>
        </div>
        <div className="mt-2.5 space-y-1.5">
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
            <span className="font-medium text-slate-700">Ad Account (act_...)</span>
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              Full Control
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
            <span className="font-medium text-slate-700">Facebook Page</span>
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
    title: 'Permanent System User Token জেনারেট করুন',
    subtitle: 'Generate New Token (কখনো Expire হবে না)',
    link: 'https://developers.facebook.com/tools/debug/accesstoken/',
    linkLabel: 'Token Debugger',
    points: [
      'System Users পেজে "Generate New Token" ক্লিক করে আপনার নতুন App এবং Ad Account সিলেক্ট করুন।',
      'পারমিশন দিন: ads_management, ads_read, business_management (এবং পেজ থাকলে pages_show_list, pages_read_engagement)।',
      'কুইক টেস্টের জন্য চাইলে Tools → Graph API Explorer-ও ব্যবহার করতে পারেন (তবে ওয়েব প্যানেলের জন্য System User Token বেস্ট)।',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">Generate New Token</span>
          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
            Permanent Token
          </span>
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1">
          {[
            'ads_management',
            'ads_read',
            'business_management',
            'pages_show_list',
          ].map((perm) => (
            <div key={perm} className="flex items-center gap-1 text-slate-700">
              <CheckSquare className="h-3 w-3 shrink-0 text-indigo-600" />
              <code className="truncate font-mono text-[10px]">{perm}</code>
            </div>
          ))}
        </div>
        <div className="mt-2 rounded border border-slate-200 bg-white px-2 py-1 font-mono text-[10px] text-slate-500">
          EAAQx7...9zK2 (Copy &amp; Paste Above)
        </div>
      </div>
    ),
  },
  {
    num: '4',
    title: 'প্যানেলে কানেক্ট, বাজেট ও CBO ম্যানেজমেন্ট',
    subtitle: 'Auto-Discover + Offset 100 + CBO Support',
    link: 'https://developers.facebook.com/tools/explorer/',
    linkLabel: 'Graph API Explorer',
    points: [
      'উপরের টোকেন ঘরে System User Token পেস্ট করে "Test & Discover Accounts" ক্লিক করলেই আপনার Ad Account (act_...) ও Page অটো-সিলেক্ট হয়ে যাবে।',
      'বাজেট এডিট করার সময় প্যানেল অটোমেটিক USD offset 100 (Amount × 100) পাঠায়; CBO ক্যাম্পেইনের বাজেট Campaigns ট্যাব থেকেই পরিবর্তন করুন।',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">Discovered Assets</span>
          <span className="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
            Ready ✓
          </span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <span className="rounded-lg border border-indigo-300 bg-indigo-50 px-2 py-1 font-mono text-[10px] font-semibold text-indigo-700">
            act_1474860756792077 · USD
          </span>
          <span className="rounded-lg border border-slate-200 bg-white px-2 py-1 font-mono text-[10px] text-slate-600">
            CBO &amp; AdSet Budget ✓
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
              Step-by-Step Setup Tutorial (System User Token &amp; Ad Account)
            </p>
            <p className="text-[11px] text-slate-500">
              Meta Developers ও Business Settings থেকে Permanent Token তৈরি ও কানেক্ট করার ৪টি ধাপ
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
