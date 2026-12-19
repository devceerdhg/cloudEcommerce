import { Suspense, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { adminApi } from '../../api/admin.api';
import { useAdminMockStore } from '../../store/adminMockStore';
import { Navbar } from '../../components/layout/Navbar';
import { Footer } from '../../components/layout/Footer';
import { MobileBottomNav } from '../../components/layout/MobileBottomNav';
import { CartDrawer } from '../../components/shop/CartDrawer';
import { lazyWithRetry } from '../../utils/lazyWithRetry';
import { PageBuilderRenderer } from './builder/PageBuilderRenderer';

const MarketplaceNavbar = lazyWithRetry(() =>
  import('../../components/layout/MarketplaceNavbar').then((m) => ({
    default: m.MarketplaceNavbar,
  }))
);
const MarketplaceFooter = lazyWithRetry(() =>
  import('../../components/layout/MarketplaceFooter').then((m) => ({
    default: m.MarketplaceFooter,
  }))
);

export function CmsPageView() {
  const { slug } = useParams();
  const activeTheme = useAdminMockStore((s) => s.siteThemeConfig?.activeTheme || 'default');
  const isMarketplace = activeTheme === 'marketplace';

  const { data: page, isLoading, isError } = useQuery({
    queryKey: ['cms', 'public', 'page', slug],
    queryFn: () => adminApi.getPublicCmsPage(slug),
    enabled: Boolean(slug),
  });

  useEffect(() => {
    if (!page) return;
    if (page.seoTitle || page.title) {
      document.title = page.seoTitle || page.title;
    }
  }, [page]);

  const layoutMode = page?.layoutMode || 'DEFAULT';
  const showHeader = layoutMode === 'DEFAULT' || layoutMode === 'HEADER_ONLY';
  const showFooter = layoutMode === 'DEFAULT' || layoutMode === 'FOOTER_ONLY';
  const isCanvas = layoutMode === 'CANVAS';

  const headerEl = showHeader ? (
    isMarketplace ? (
      <Suspense fallback={<div className="h-24 border-b border-line bg-white" />}>
        <MarketplaceNavbar />
      </Suspense>
    ) : (
      <Navbar />
    )
  ) : null;

  const footerEl = showFooter ? (
    isMarketplace ? (
      <Suspense fallback={null}>
        <MarketplaceFooter />
      </Suspense>
    ) : (
      <Footer />
    )
  ) : null;

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas text-ink">
        {headerEl}
        <div className="flex flex-1 items-center justify-center px-4 py-16 text-sm text-ink-muted">
          Loading page...
        </div>
        {footerEl}
      </div>
    );
  }

  if (isError || !page) {
    return (
      <div className="flex min-h-screen flex-col bg-canvas text-ink">
        {headerEl}
        <div className="mx-auto flex max-w-2xl flex-1 flex-col items-center justify-center px-4 py-20 text-center">
          <h1 className="font-serif text-3xl font-semibold text-ink">Page Not Found</h1>
          <p className="mt-2 text-sm text-ink-muted">
            The page you are looking for is unavailable or has been moved.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-ink px-6 py-2.5 text-xs font-semibold text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Home
          </Link>
        </div>
        {footerEl}
      </div>
    );
  }

  const isRawHtml = page.renderMode === 'raw_html' && Boolean(page.rawHtml);
  const hasBuilderSections = Array.isArray(page.builderData?.sections) && page.builderData.sections.length > 0;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      {headerEl}

      <main className={isCanvas || isRawHtml ? 'w-full flex-1' : 'mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-10 lg:px-8'}>
        {isRawHtml ? (
          <iframe
            title={page.title || 'Page'}
            srcDoc={page.rawHtml}
            sandbox="allow-same-origin allow-popups allow-forms"
            onLoad={(e) => {
              try {
                const doc = e.currentTarget.contentDocument;
                if (doc?.documentElement) {
                  e.currentTarget.style.height = `${Math.max(
                    window.innerHeight,
                    doc.documentElement.scrollHeight + 24
                  )}px`;
                }
              } catch {
                // ignore
              }
            }}
            className="block min-h-screen w-full border-0 bg-white"
          />
        ) : hasBuilderSections ? (
          <PageBuilderRenderer
            builderData={page.builderData}
            pageId={page._id}
            pageSlug={page.slug}
            previewMode="desktop"
            isEditing={false}
          />
        ) : (
          <article className="mx-auto max-w-4xl rounded-3xl border border-line bg-white p-6 shadow-2xs sm:p-10">
            <h1 className="font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              {page.title}
            </h1>
            {page.excerpt && <p className="mt-2 text-sm text-ink-muted">{page.excerpt}</p>}
            {page.content && (
              <div className="mt-6 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                {page.content}
              </div>
            )}
          </article>
        )}
      </main>

      {footerEl}
      {!isCanvas && <MobileBottomNav />}
      <CartDrawer />
    </div>
  );
}
