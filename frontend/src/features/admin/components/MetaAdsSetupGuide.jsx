import { useState } from 'react';
import { BookOpen, CheckSquare, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';

const STEPS = [
  {
    num: '1',
    title: 'Create a Meta App (Development Mode is enough)',
    subtitle: 'developers.facebook.com → My Apps → Create App',
    link: 'https://developers.facebook.com/',
    linkLabel: 'Open Meta Developers',
    points: [
      'Go to developers.facebook.com → My Apps → Create App.',
      'Enter an App Name (e.g. Store Ads Panel) → Use Case: "Other" → Next → App Type: "Business" → Create.',
      'In App Dashboard, click Add Product → "Marketing API" → Set Up. For your own Business Ad Account, you do not need to take the app Live — Development Mode works 100%.',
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
    title: 'Add the App to Your Business Portfolio',
    subtitle: 'Business Settings → Accounts → Apps → Add an App',
    link: 'https://business.facebook.com/',
    linkLabel: 'Open Business Settings',
    points: [
      'If you skip this, the app will not appear in the dropdown when generating a token.',
      'Copy the App ID from developers.facebook.com → My Apps → Your App → Settings → Basic.',
      'Go to business.facebook.com → Business Settings → Accounts → Apps → Add → "Add an App", paste your App ID, and click Add.',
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
            ✓ App will be linked to your Business Portfolio
          </p>
        </div>
      </div>
    ),
  },
  {
    num: '3',
    title: 'Create a System User',
    subtitle: 'Business Settings → Users → System Users → Add',
    link: 'https://business.facebook.com/',
    linkLabel: 'Open System Users',
    points: [
      'Always generate tokens with a System User instead of a personal Facebook ID.',
      'Go to business.facebook.com → Business Settings → Users → System Users → Add.',
      'Enter a System User Name (e.g. Panel System User), select Role: "Admin", and click Create.',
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
    title: 'Assign Assets to the System User (2 Places)',
    subtitle: 'Most important step (both Apps & Ad Accounts)',
    link: 'https://business.facebook.com/',
    linkLabel: 'Assign Assets',
    points: [
      'Skipping this causes "No permissions available". Select your System User and click "Add Assets":',
      'A) Apps: Add Assets → Apps → select your App → Role: Admin (Full Control) → Save.',
      'B) Ad Accounts: Add Assets → Ad Accounts → select your Ad Account → Role: Admin (Full Control) → Save (also assign your Page).',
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
    title: 'Generate a Permanent Token',
    subtitle: 'Generate New Token → 4-Step Popup',
    link: 'https://business.facebook.com/',
    linkLabel: 'Generate Token',
    points: [
      'Go to System Users → select your System User → click "Generate New Token".',
      'Step 1: Select your App from the dropdown → Next. Step 2: Set Expiration to "Never" → Next.',
      'Step 3: Check ads_management (edit/budget/on-off), ads_read (reporting), and business_management, then click Generate Token and copy the token (EAA...).',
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
          EAAQx7...9zK2 (shown once — copy it now)
        </div>
      </div>
    ),
  },
  {
    num: '6',
    title: 'Verify & Connect Your Token Here',
    subtitle: 'developers.facebook.com/tools/debug/',
    link: 'https://developers.facebook.com/tools/debug/',
    linkLabel: 'Open Token Debugger',
    points: [
      'Paste the token into the Token Debugger and click Debug: verify that Scopes includes ads_management and Expires shows Never.',
      'Then paste the token in the form above, click "Save Settings", and click "Test & Discover Accounts" to auto-link your Ad Account and Page.',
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
              Step-by-Step Setup Tutorial (6 Steps to Generate Token)
            </p>
            <p className="text-[11px] text-slate-500">
              Create App, add to Business, configure System User &amp; asset permissions, and generate a permanent token
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700">
          {open ? 'Hide Guide' : 'Show Guide'}
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </span>
      </button>

      {open && (
        <div className="mt-4 grid gap-3.5 md:grid-cols-2">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="flex min-w-0 flex-col justify-between rounded-xl border border-slate-200 bg-white p-4"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex min-w-0 flex-1 items-center gap-2.5">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                      {step.num}
                    </span>
                    <div className="min-w-0">
                      <h3 className="text-xs font-semibold text-slate-900 sm:text-sm">
                        {step.title}
                      </h3>
                      <p className="break-all font-mono text-[10px] text-slate-400">{step.subtitle}</p>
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
