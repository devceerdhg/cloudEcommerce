import { AdminCmsPanel } from './components/AdminCmsPanel';

const HEADERS = {
  pages: {
    title: 'Website Pages',
    subtitle: 'Create and manage custom storefront pages, policies, and landing content.',
  },
  posts: {
    title: 'Posts & Store Updates',
    subtitle: 'Publish news, style guides, announcements, and blog articles.',
  },
  menus: {
    title: 'Navigation Menus',
    subtitle: 'Customize header, footer, and mobile drawer navigation links.',
  },
};

export function AdminCmsPage({ defaultTab = 'pages' }) {
  const meta = HEADERS[defaultTab] || HEADERS.pages;
  return (
    <div className="min-w-0 space-y-5 sm:space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">{meta.title}</h1>
        <p className="text-xs text-slate-500">{meta.subtitle}</p>
      </div>
      <AdminCmsPanel key={defaultTab} mode={defaultTab} />
    </div>
  );
}
