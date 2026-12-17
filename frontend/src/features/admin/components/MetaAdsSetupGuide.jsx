import { useState } from 'react';
import { BookOpen, CheckSquare, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

const STEPS = [
  {
    num: '1',
    title: 'Meta App তৈরি করুন (Development Mode-ই যথেষ্ট)',
    subtitle: 'developers.facebook.com → My Apps → Create App',
    link: 'https://developers.facebook.com/',
    linkLabel: 'Open Meta Developers',
    points: [
      'developers.facebook.com → উপরে My Apps → Create App-এ ক্লিক করুন।',
      'App Name দিন (যেমন: DT Collection Panel) → Use Case: "Other" → Next → App Type: "Business" → Create।',
      'App Dashboard-এ Add Product → "Marketing API" → Set Up করুন। নিজের Business-এর Ad Account-এর জন্য App Live করতে হবে না, Development Mode-এই ১০০% কাজ করবে।',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">My Apps → Create App</span>
          <span className="rounded bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
            Dev Mode ✓
          </span>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-2">
          <div className="rounded-lg border border-blue-300 bg-blue-50/70 p-2">
            <p className="font-semibold text-blue-800">Use Case: Other</p>
            <p className="text-[10px] text-slate-500">App Type: Business</p>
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
    title: 'App-টি আপনার Business-এ Add করুন',
    subtitle: 'Business Settings → Accounts → Apps → Add an App',
    link: 'https://business.facebook.com/',
    linkLabel: 'Open Business Settings',
    points: [
      'এটি না করলে Token নেওয়ার সময় Dropdown-এ App দেখাবে না।',
      'developers.facebook.com → My Apps → আপনার App → Settings → Basic থেকে উপরে থাকা App ID কপি করুন।',
      'business.facebook.com → Business Settings → Accounts → Apps → Add → "Add an App"-এ ক্লিক করে App ID পেস্ট করে Add করুন।',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">Accounts → Apps → Add</span>
          <span className="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
            Add an App
          </span>
        </div>
        <div className="mt-2.5 space-y-1.5">
          <div className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-[10px] text-slate-600">
            App ID: Settings → Basic → Paste ID
          </div>
          <p className="text-[10px] text-emerald-700 font-medium">
            ✓ App আপনার Business Portfolio-তে যুক্ত হবে
          </p>
        </div>
      </div>
    ),
  },
  {
    num: '3',
    title: 'System User তৈরি করুন',
    subtitle: 'Business Settings → Users → System Users → Add',
    link: 'https://business.facebook.com/',
    linkLabel: 'Open System Users',
    points: [
      'পার্সোনাল Facebook ID নয়, System User দিয়েই Token বানাবেন।',
      'business.facebook.com → Business Settings → Users → System Users → Add ক্লিক করুন।',
      'System User Name দিন (যেমন: Panel System User) এবং Role: "Admin" সিলেক্ট করে Create করুন।',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">Users → System Users</span>
          <span className="rounded bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
            + Add
          </span>
        </div>
        <div className="mt-2.5 flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-2">
          <span className="font-semibold text-slate-800">Panel System User</span>
          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
            Role: Admin
          </span>
        </div>
      </div>
    ),
  },
  {
    num: '4',
    title: 'System User-কে ২ জায়গায় Assets Permission দিন',
    subtitle: 'সবচেয়ে গুরুত্বপূর্ণ ধাপ (Apps + Ad Accounts দুটোই)',
    link: 'https://business.facebook.com/',
    linkLabel: 'Assign Assets',
    points: [
      'এটি না করলে "No permissions available" আসবে। লিস্ট থেকে Panel System User সিলেক্ট করে "Add Assets" ক্লিক করুন:',
      'A) Apps: Add Assets → Apps → আপনার App টিক দিন → Role: Admin (Full Control) → Save।',
      'B) Ad Accounts: আবার Add Assets → Ad Accounts → আপনার Ad Account টিক দিন → Role: Admin (Full Control) → Save (সাথে Page-ও অ্যাসাইন করুন)।',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">Add Assets (2 Places Required)</span>
          <span className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700">
            Save
          </span>
        </div>
        <div className="mt-2.5 space-y-1.5">
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
            <span className="font-medium text-slate-700">A) Apps → Your Panel App</span>
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              Admin
            </span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
            <span className="font-medium text-slate-700">B) Ad Accounts → Your Ad Acc</span>
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
              Admin
            </span>
          </div>
        </div>
      </div>
    ),
  },
  {
    num: '5',
    title: 'Permanent Token Generate করুন',
    subtitle: 'Generate New Token → 4-Step Popup',
    link: 'https://business.facebook.com/',
    linkLabel: 'Generate Token',
    points: [
      'System Users → আপনার System User সিলেক্ট করে "Generate New Token" ক্লিক করুন।',
      'Step 1: Dropdown থেকে আপনার App সিলেক্ট করুন → Next। Step 2: Expiration "Never" দিন → Next।',
      'Step 3: ads_management (এডিট/বাজেট/On-Off-এর জন্য), ads_read (রিপোর্ট) ও business_management টিক দিয়ে Generate Token ক্লিক করুন ও Token (EAA...) কপি করুন।',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">Generate New Token</span>
          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
            Expiration: Never
          </span>
        </div>
        <div className="mt-2 space-y-1">
          {['ads_management', 'ads_read', 'business_management'].map((perm) => (
            <div key={perm} className="flex items-center gap-1.5 text-slate-700">
              <CheckSquare className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
              <code className="font-mono text-[10px]">{perm}</code>
            </div>
          ))}
        </div>
        <div className="mt-2 rounded border border-slate-200 bg-white px-2 py-1 font-mono text-[10px] text-slate-500">
          EAAQx7...9zK2 (একবারই দেখাবে—কপি করুন)
        </div>
      </div>
    ),
  },
  {
    num: '6',
    title: 'Token টেস্ট করে এখানে কানেক্ট করুন',
    subtitle: 'developers.facebook.com/tools/debug/',
    link: 'https://developers.facebook.com/tools/debug/',
    linkLabel: 'Open Token Debugger',
    points: [
      'Token Debugger-এ টোকেনটি পেস্ট করে Debug করুন: Scopes-এ ads_management এবং Expires: Never দেখাচ্ছে কিনা নিশ্চিত হোন।',
      'এরপর উপরের ফর্মে Token পেস্ট করে "Save Settings" এবং "Test & Discover Accounts" ক্লিক করুন—আপনার Ad Account ও Page অটোমেটিক সেট হয়ে যাবে!',
    ],
    mockup: (
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px]">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="font-semibold text-slate-800">Access Token Debugger</span>
          <span className="rounded bg-indigo-600 px-2 py-0.5 text-[10px] font-semibold text-white">
            Expires: Never ✓
          </span>
        </div>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-1 font-mono text-[10px] font-semibold text-emerald-700">
            Scopes: ads_management, ads_read ✓
          </span>
          <span className="rounded-lg border border-indigo-300 bg-indigo-50 px-2 py-1 font-mono text-[10px] font-semibold text-indigo-700">
            Ready to Connect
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
              Step-by-Step Setup Tutorial (Token পাওয়া পর্যন্ত সম্পূর্ণ ৬ ধাপ)
            </p>
            <p className="text-[11px] text-slate-500">
              App তৈরি, Business-এ Add, System User + ২ জায়গায় Assets Permission ও Permanent Token গাইড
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
