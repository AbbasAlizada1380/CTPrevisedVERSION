import { useLang } from "../i18n";
import { useSite, imageUrl } from "../api";
import { PageHeader, SERVICE_ICONS, LoadError, PageSkeleton, EmptyNote } from "../components";
import { PrimaryAction } from "../SiteLayout";
import useDocumentTitle from "../useDocumentTitle";

export default function ServicesPage() {
  const { t, pick } = useLang();
  const { data, isLoading, isError, refetch } = useSite();
  useDocumentTitle(t("services"));

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <LoadError onRetry={refetch} />;
  const { services, settings } = data;

  return (
    <>
      <PageHeader title={t("services")} intro={pick(settings.heroText)} />
      <section className="mx-auto max-w-6xl px-5 py-16">
        {services.length === 0 ? (
          <EmptyNote>{t("emptyServices")}</EmptyNote>
        ) : (
          <ul>
            {services.map((s) => {
              const Icon = SERVICE_ICONS[s.icon] || SERVICE_ICONS.plate;
              const img = imageUrl(s.image);
              return (
                <li
                  key={s.id}
                  className="grid gap-6 border-b border-[var(--rule)] py-10 md:grid-cols-[auto_1fr_minmax(0,280px)] md:items-start"
                >
                  <span className="grid h-14 w-14 place-items-center rounded-full bg-[var(--ink)] text-[var(--cyan)]">
                    <Icon size={26} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="display text-2xl md:text-3xl">{pick(s.title)}</h2>
                    <p className="mt-3 text-lg text-[var(--ink-soft)] measure">{pick(s.description)}</p>
                  </div>
                  {img && (
                    <img src={img} alt="" loading="lazy" className="w-full aspect-[4/3] object-cover rounded-md bg-[var(--plate)]" />
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <div className="mt-14 flex flex-wrap items-center gap-6">
          <p className="text-lg font-bold">{t("contactIntro")}</p>
          <PrimaryAction settings={settings} />
        </div>
      </section>
    </>
  );
}
