import { useLang } from "../i18n";
import { useSite } from "../api";
import { PageHeader, Paragraphs, PlateFigure, LoadError, PageSkeleton, SERVICE_ICONS, TextLink } from "../components";
import { PrimaryAction } from "../SiteLayout";
import useDocumentTitle from "../useDocumentTitle";

export default function AboutPage() {
  const { t, pick } = useLang();
  const { data, isLoading, isError, refetch } = useSite();
  useDocumentTitle(t("about"));

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <LoadError onRetry={refetch} />;
  const { settings, services } = data;

  return (
    <>
      <PageHeader title={pick(settings.aboutTitle) || t("about")} />
      <section className="mx-auto max-w-6xl px-5 py-16 grid gap-14 lg:grid-cols-[1.3fr_1fr] items-start">
        <div>
          <Paragraphs text={pick(settings.about)} className="text-lg measure" />
          <div className="mt-10">
            <PrimaryAction settings={settings} />
          </div>
        </div>
        <PlateFigure width={745} height={605} />
      </section>

      {services.length > 0 && (
        <section className="mx-auto max-w-6xl px-5 pb-8">
          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-[var(--rule)] pt-10">
            <h2 className="display text-3xl">{t("whatWeDo")}</h2>
            <TextLink to="/services">{t("allServices")}</TextLink>
          </div>
          <ul className="mt-8 flex flex-wrap gap-3">
            {services.map((s) => {
              const Icon = SERVICE_ICONS[s.icon] || SERVICE_ICONS.plate;
              return (
                <li key={s.id} className="inline-flex items-center gap-2 rounded-full border border-[var(--rule)] px-4 py-2 font-bold">
                  <Icon size={18} className="text-[var(--blue)]" aria-hidden="true" />
                  {pick(s.title)}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}
