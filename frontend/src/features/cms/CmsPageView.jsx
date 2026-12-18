import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft } from 'lucide-react';
import { adminApi } from '../../api/admin.api';

export function CmsPageView() {
  const { slug } = useParams();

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

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-ink-muted">
        Loading page...
      </div>
    );
  }

  if (isError || !page) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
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
    );
  }

  const maxW = page.template === 'FULL_WIDTH' ? 'max-w-6xl' : 'max-w-4xl';

  return (
    <article className={`mx-auto ${maxW} px-4 py-10 sm:px-6 lg:px-8`}>
      <div className="rounded-3xl border border-line bg-white p-6 shadow-2xs sm:p-10">
        {page.template === 'POLICY' && (
          <span className="inline-block rounded-full bg-rose-tint px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-rose-brand">
            Store Policy
          </span>
        )}
        <h1 className="mt-2 font-serif text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {page.title}
        </h1>
        {page.excerpt && (
          <p className="mt-2 text-sm text-ink-muted">{page.excerpt}</p>
        )}
        {page.featuredImage && (
          <img
            src={page.featuredImage}
            alt={page.title}
            className="mt-6 max-h-96 w-full rounded-2xl object-cover"
          />
        )}
        <div className="mt-6 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
          {page.content}
        </div>
      </div>
    </article>
  );
}
