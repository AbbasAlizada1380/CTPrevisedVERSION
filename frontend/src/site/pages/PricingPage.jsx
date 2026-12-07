import { useLang } from "../i18n";
import { useSite } from "../api";
import {
  PageHeader,
  SizeDiagram,
  LoadError,
  PageSkeleton,
  EmptyNote,
  usePriceLabel,
  useSizeLabel,
} from "../components";
import { PrimaryAction } from "../SiteLayout";
import useDocumentTitle from "../useDocumentTitle";

export default function PricingPage() {
  const { t, pick } = useLang();
  const { data, isLoading, isError, refetch } = useSite();
  const priceLabel = usePriceLabel();
  const sizeLabel = useSizeLabel();
  useDocumentTitle(t("pricing"));

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <LoadError onRetry={refetch} />;
  const { prices, settings } = data;
  const maxMm = Math.max(...prices.map((p) => Math.max(p.widthMm || 0, p.heightMm || 0)), 1);

  return (
    <>
      <PageHeader title={t("pricing")} intro={t("pricesNote")} />
      <section className="mx-auto max-w-6xl px-5 py-16">
        {prices.length === 0 ? (
          <EmptyNote>{t("emptyPrices")}</EmptyNote>
        ) : (
          <>
            <h2 className="display text-3xl">{t("plateSizes")}</h2>
            <p className="mt-2 text-[var(--ink-soft)]">{t("plateSizesIntro")}</p>
            <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {prices.map((p) => (
                <li key={p.id} className="flex flex-col gap-4">
                  <div className="h-[226px] flex items-end">
                    <SizeDiagram widthMm={p.widthMm} heightMm={p.heightMm} maxMm={maxMm} maxPx={280} />
                  </div>
                  <div className="flex items-baseline justify-between gap-4 border-t border-[var(--rule)] pt-3">
                    <div>
                      <div className="text-lg font-bold">{sizeLabel(p)}</div>
                      {pick(p.name) && p.widthMm ? <div className="text-sm text-[var(--ink-soft)]">{pick(p.name)}</div> : null}
                      {pick(p.note) && <div className="text-sm text-[var(--ink-soft)]">{pick(p.note)}</div>}
                    </div>
                    <div className="text-end shrink-0">
                      <div className="text-lg font-bold text-[var(--blue)]">{priceLabel(p)}</div>
                      {p.price != null && pick(p.unit) && <div className="text-sm text-[var(--ink-soft)]">{pick(p.unit)}</div>}
                    </div>
                  </div>
                </li>
              ))}
            </ul>

            {/* Compact table for quick comparison */}
            <div className="mt-20 overflow-x-auto">
              <table className="w-full text-start border-collapse">
                <thead>
                  <tr className="border-b-2 border-[var(--ink)]">
                    <th scope="col" className="py-3 text-start">{t("size")}</th>
                    <th scope="col" className="py-3 text-start">{t("note")}</th>
                    <th scope="col" className="py-3 text-end">{t("price")}</th>
                  </tr>
                </thead>
                <tbody>
                  {prices.map((p) => (
                    <tr key={p.id} className="border-b border-[var(--rule)]">
                      <td className="py-3 font-bold whitespace-nowrap">{sizeLabel(p)}</td>
                      <td className="py-3 text-[var(--ink-soft)]">{[pick(p.name) && p.widthMm ? pick(p.name) : "", pick(p.note)].filter(Boolean).join("، ")}</td>
                      <td className="py-3 text-end font-bold whitespace-nowrap">{priceLabel(p)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
        <div className="mt-14 flex flex-wrap items-center gap-6">
          <p className="text-lg font-bold">{t("contactIntro")}</p>
          <PrimaryAction settings={settings} />
        </div>
      </section>
    </>
  );
}
