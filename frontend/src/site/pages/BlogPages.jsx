import { Link, useParams, useSearchParams } from "react-router-dom";
import { useLang } from "../i18n";
import { usePosts, usePost, imageUrl } from "../api";
import { PageHeader, Paragraphs, LoadError, PageSkeleton, EmptyNote, ColorBar } from "../components";
import useDocumentTitle from "../useDocumentTitle";
import NotFoundPage from "./NotFoundPage";

export function BlogListPage() {
  const { t, pick, formatDate, formatNumber } = useLang();
  const [params, setParams] = useSearchParams();
  const page = Math.max(1, parseInt(params.get("page"), 10) || 1);
  const { data, isLoading, isError, refetch } = usePosts(page);
  useDocumentTitle(t("blog"));

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <LoadError onRetry={refetch} />;

  return (
    <>
      <PageHeader title={t("blog")} />
      <section className="mx-auto max-w-6xl px-5 py-16">
        {data.posts.length === 0 ? (
          <EmptyNote>{t("emptyPosts")}</EmptyNote>
        ) : (
          <ul className="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
            {data.posts.map((p) => (
              <li key={p.id}>
                <Link to={`/blog/${p.slug}`} className="group block">
                  {p.image ? (
                    <img src={imageUrl(p.image)} alt="" loading="lazy" className="w-full aspect-[16/10] object-cover rounded-md bg-[var(--plate)]" />
                  ) : (
                    <div className="aspect-[16/10] rounded-md bg-[var(--plate)] flex flex-col justify-end overflow-hidden">
                      <ColorBar />
                    </div>
                  )}
                  <time className="mt-4 block text-sm text-[var(--ink-soft)]" dateTime={p.publishedAt}>
                    {formatDate(p.publishedAt)}
                  </time>
                  <h2 className="mt-1 text-xl font-bold group-hover:text-[var(--blue)]">{pick(p.title)}</h2>
                  {pick(p.excerpt) && <p className="mt-2 text-[var(--ink-soft)]">{pick(p.excerpt)}</p>}
                </Link>
              </li>
            ))}
          </ul>
        )}

        {data.totalPages > 1 && (
          <nav className="mt-16 flex items-center justify-center gap-4" aria-label={t("page")}>
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setParams({ page: String(page - 1) })}
              className="rounded-md border border-[var(--rule)] px-4 py-2 font-bold disabled:opacity-40"
            >
              {t("previous")}
            </button>
            <span>
              {t("page")} {formatNumber(page)} {t("of")} {formatNumber(data.totalPages)}
            </span>
            <button
              type="button"
              disabled={page >= data.totalPages}
              onClick={() => setParams({ page: String(page + 1) })}
              className="rounded-md border border-[var(--rule)] px-4 py-2 font-bold disabled:opacity-40"
            >
              {t("next")}
            </button>
          </nav>
        )}
      </section>
    </>
  );
}

export function BlogPostPage() {
  const { slug } = useParams();
  const { t, pick, formatDate } = useLang();
  const { data, isLoading, isError, error, refetch } = usePost(slug);
  useDocumentTitle(data ? pick(data.title) : t("blog"));

  if (isLoading) return <PageSkeleton />;
  if (error?.response?.status === 404) return <NotFoundPage />;
  if (isError || !data) return <LoadError onRetry={refetch} />;

  return (
    <article>
      <header className="bg-[var(--plate)]">
        <div className="mx-auto max-w-3xl px-5 pt-12 pb-12 md:pt-16">
          <Link to="/blog" className="font-bold text-[var(--blue)] hover:underline underline-offset-4">
            {t("backToArticles")}
          </Link>
          <h1 className="display mt-6 text-4xl md:text-5xl">{pick(data.title)}</h1>
          <time className="mt-4 block text-[var(--ink-soft)]" dateTime={data.publishedAt}>
            {formatDate(data.publishedAt)}
          </time>
        </div>
        <ColorBar />
      </header>
      <div className="mx-auto max-w-3xl px-5 py-12">
        {data.image && <img src={imageUrl(data.image)} alt="" className="mb-10 w-full rounded-md" />}
        {pick(data.excerpt) && <p className="text-xl font-bold mb-8">{pick(data.excerpt)}</p>}
        <Paragraphs text={pick(data.body)} className="text-lg" />
      </div>
    </article>
  );
}
