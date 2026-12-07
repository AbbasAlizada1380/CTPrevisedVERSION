import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Clock, Phone } from "lucide-react";
import { useLang } from "../i18n";
import { useSite, imageUrl, telLink } from "../api";
import {
  ColorBar,
  PlateFigure,
  SectionHeading,
  TextLink,
  SizeDiagram,
  SERVICE_ICONS,
  LoadError,
  PageSkeleton,
  usePriceLabel,
  useSizeLabel,
} from "../components";
import { PrimaryAction } from "../SiteLayout";
import useDocumentTitle from "../useDocumentTitle";

const SLIDE_MS = 7000;

function Hero({ settings, slides }) {
  const { t, pick } = useLang();
  const items = slides.length ? slides : [{ id: "default", title: settings.tagline, subtitle: settings.heroText }];
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const current = items[Math.min(index, items.length - 1)];

  useEffect(() => {
    if (items.length < 2 || paused) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const id = setInterval(() => setIndex((i) => (i + 1) % items.length), SLIDE_MS);
    return () => clearInterval(id);
  }, [items.length, paused]);

  return (
    <section
      className="bg-[var(--plate)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="mx-auto max-w-6xl px-5 py-14 md:py-20 grid items-center gap-12 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <div aria-live="polite">
            <h1 key={`t-${current.id}`} className="display text-4xl sm:text-5xl md:text-6xl text-balance">
              {pick(current.title) || pick(settings.tagline)}
            </h1>
            {(pick(current.subtitle) || pick(settings.heroText)) && (
              <p key={`s-${current.id}`} className="mt-6 text-lg md:text-xl text-[var(--ink-soft)] measure">
                {pick(current.subtitle) || pick(settings.heroText)}
              </p>
            )}
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <PrimaryAction settings={settings} className="px-6 py-3.5 text-lg" />
            <Link
              to="/pricing"
              className="inline-flex items-center rounded-md border-2 border-[var(--ink)] px-6 py-3 text-lg font-bold hover:bg-[var(--ink)] hover:text-white transition-colors"
            >
              {t("seePrices")}
            </Link>
          </div>
          {items.length > 1 && (
            <div className="mt-10 flex gap-2">
              {items.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`${t("showSlide")} ${i + 1}`}
                  aria-current={i === index}
                  className={`h-2 rounded-full transition-all ${i === index ? "w-10 bg-[var(--blue)]" : "w-5 bg-[var(--plate-dark)] hover:bg-[var(--ink-soft)]"}`}
                />
              ))}
            </div>
          )}
        </div>
        <div className="max-w-xl w-full justify-self-center lg:justify-self-end">
          {/* The laser exposure runs once, on first load */}
          <PlateFigure animate image={imageUrl(current.image)} />
        </div>
      </div>
      <ColorBar />
    </section>
  );
}

function Services({ services }) {
  const { t, pick } = useLang();
  if (!services.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 py-20">
      <SectionHeading title={t("whatWeDo")} action={<TextLink to="/services">{t("allServices")}</TextLink>} />
      <ul className="grid gap-x-12 md:grid-cols-2">
        {services.slice(0, 6).map((s) => {
          const Icon = SERVICE_ICONS[s.icon] || SERVICE_ICONS.plate;
          return (
            <li key={s.id} className="flex gap-5 border-t border-[var(--rule)] py-7">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[var(--plate)] text-[var(--blue)]">
                <Icon size={24} aria-hidden="true" />
              </span>
              <div>
                <h3 className="text-xl font-bold">{pick(s.title)}</h3>
                <p className="mt-1.5 text-[var(--ink-soft)]">{pick(s.description)}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Sizes({ prices }) {
  const { t, pick } = useLang();
  const priceLabel = usePriceLabel();
  const sizeLabel = useSizeLabel();
  if (!prices.length) return null;
  const maxMm = Math.max(...prices.map((p) => Math.max(p.widthMm || 0, p.heightMm || 0)), 1);
  return (
    <section className="bg-[var(--plate)]/60 border-y border-[var(--rule)]">
      <div className="mx-auto max-w-6xl px-5 py-20">
        <SectionHeading
          title={t("plateSizes")}
          intro={t("plateSizesIntro")}
          action={<TextLink to="/pricing">{t("seePrices")}</TextLink>}
        />
        <ul className="flex items-end gap-8 overflow-x-auto pb-4 -mx-5 px-5 snap-x">
          {prices.map((p) => (
            <li key={p.id} className="snap-start shrink-0 flex flex-col items-start gap-3">
              <SizeDiagram widthMm={p.widthMm} heightMm={p.heightMm} maxMm={maxMm} maxPx={200} />
              <div>
                <div className="font-bold whitespace-nowrap" dir="auto">{sizeLabel(p)}</div>
                {pick(p.note) && <div className="text-sm text-[var(--ink-soft)]">{pick(p.note)}</div>}
                <div className="text-sm text-[var(--blue)] font-bold">{priceLabel(p)}</div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function GalleryPreview({ gallery }) {
  const { t, pick } = useLang();
  const items = gallery.filter((g) => g.image).slice(0, 5);
  if (!items.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 py-20">
      <SectionHeading title={t("recentWork")} action={<TextLink to="/gallery">{t("viewGallery")}</TextLink>} />
      <div className="grid gap-4 grid-cols-2 md:grid-cols-4 md:grid-rows-2">
        {items.map((g, i) => (
          <Link
            key={g.id}
            to="/gallery"
            className={`group relative overflow-hidden rounded-md bg-[var(--plate)] ${i === 0 ? "col-span-2 row-span-2 aspect-square md:aspect-auto" : "aspect-[4/3]"}`}
          >
            <img
              src={imageUrl(g.image)}
              alt={pick(g.title)}
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </Link>
        ))}
      </div>
    </section>
  );
}

function AboutBand({ settings }) {
  const { t, pick } = useLang();
  const first = (pick(settings.about) || "").split(/\n\s*\n/)[0];
  if (!first) return null;
  return (
    <section className="bg-[var(--ink)] text-white">
      <div className="mx-auto max-w-6xl px-5 py-20 grid gap-10 md:grid-cols-[1fr_1.4fr] items-start">
        <h2 className="display text-3xl md:text-5xl">{pick(settings.aboutTitle) || t("about")}</h2>
        <div>
          <p className="text-lg text-white/80 measure">{first}</p>
          <Link to="/about" className="mt-6 inline-block font-bold text-[var(--cyan)] underline underline-offset-[6px] decoration-2 hover:text-white">
            {t("moreAboutUs")}
          </Link>
        </div>
      </div>
    </section>
  );
}

function LatestPosts({ posts }) {
  const { t, pick, formatDate } = useLang();
  if (!posts.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 py-20">
      <SectionHeading title={t("latestArticles")} action={<TextLink to="/blog">{t("allArticles")}</TextLink>} />
      <ul className="grid gap-8 md:grid-cols-3">
        {posts.map((p) => (
          <li key={p.id} className="border-t-4 border-[var(--ink)] pt-5">
            <time className="text-sm text-[var(--ink-soft)]" dateTime={p.publishedAt}>
              {formatDate(p.publishedAt)}
            </time>
            <h3 className="mt-2 text-xl font-bold">
              <Link to={`/blog/${p.slug}`} className="hover:text-[var(--blue)]">
                {pick(p.title)}
              </Link>
            </h3>
            {pick(p.excerpt) && <p className="mt-2 text-[var(--ink-soft)]">{pick(p.excerpt)}</p>}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ContactStrip({ settings }) {
  const { t, pick } = useLang();
  const rows = [
    pick(settings.address) && { Icon: MapPin, label: t("address"), value: pick(settings.address) },
    pick(settings.hours) && { Icon: Clock, label: t("hours"), value: pick(settings.hours) },
    settings.phone && { Icon: Phone, label: t("phone"), value: settings.phone, href: telLink(settings.phone), ltr: true },
  ].filter(Boolean);
  if (!rows.length) return null;
  return (
    <section className="mx-auto max-w-6xl px-5 pb-4">
      <div className={`rounded-lg border border-[var(--rule)] grid ${rows.length === 3 ? "md:grid-cols-3" : rows.length === 2 ? "md:grid-cols-2" : ""} divide-y md:divide-y-0 md:divide-x rtl:md:divide-x-reverse divide-[var(--rule)]`}>
        {rows.map(({ Icon, label, value, href, ltr }) => (
          <div key={label} className="flex gap-4 p-6">
            <Icon size={22} className="shrink-0 mt-1 text-[var(--blue)]" aria-hidden="true" />
            <div>
              <div className="text-sm text-[var(--ink-soft)]">{label}</div>
              {href ? (
                <a href={href} dir={ltr ? "ltr" : undefined} className="font-bold hover:text-[var(--blue)]">
                  {value}
                </a>
              ) : (
                <div className="font-bold">{value}</div>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default function HomePage() {
  const { pick } = useLang();
  const { data, isLoading, isError, refetch } = useSite();
  useDocumentTitle(data ? pick(data.settings.tagline) : "", { suffix: true });

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <LoadError onRetry={refetch} />;

  return (
    <>
      <Hero settings={data.settings} slides={data.slides} />
      <Services services={data.services} />
      <Sizes prices={data.prices} />
      <GalleryPreview gallery={data.gallery} />
      <AboutBand settings={data.settings} />
      <LatestPosts posts={data.posts} />
      <ContactStrip settings={data.settings} />
    </>
  );
}
