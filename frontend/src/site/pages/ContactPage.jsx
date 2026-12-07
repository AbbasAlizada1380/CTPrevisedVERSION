import { MapPin, Clock, Phone, Mail, MessageCircle } from "lucide-react";
import { FaFacebookF, FaInstagram, FaTelegramPlane } from "react-icons/fa";
import { useLang } from "../i18n";
import { useSite, telLink, whatsappLink } from "../api";
import { PageHeader, LoadError, PageSkeleton } from "../components";
import useDocumentTitle from "../useDocumentTitle";

/** Only allow Google Maps / OpenStreetMap embeds in the iframe. */
const safeMapUrl = (url) => {
  try {
    const u = new URL(url);
    const ok = u.protocol === "https:" && /(^|\.)google\.[a-z.]+$|(^|\.)openstreetmap\.org$/.test(u.hostname);
    return ok ? u.toString() : null;
  } catch {
    return null;
  }
};

export default function ContactPage() {
  const { t, pick } = useLang();
  const { data, isLoading, isError, refetch } = useSite();
  useDocumentTitle(t("contact"));

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <LoadError onRetry={refetch} />;
  const s = data.settings;
  const map = safeMapUrl(s.mapEmbedUrl);

  const rows = [
    s.whatsapp && { Icon: MessageCircle, label: t("whatsapp"), value: s.whatsapp, href: whatsappLink(s.whatsapp), ltr: true, external: true },
    s.phone && { Icon: Phone, label: t("phone"), value: s.phone, href: telLink(s.phone), ltr: true },
    s.email && { Icon: Mail, label: t("email"), value: s.email, href: `mailto:${s.email}`, ltr: true },
    pick(s.address) && { Icon: MapPin, label: t("address"), value: pick(s.address) },
    pick(s.hours) && { Icon: Clock, label: t("hours"), value: pick(s.hours) },
  ].filter(Boolean);

  const socials = [
    { href: s.facebook, Icon: FaFacebookF, label: "Facebook" },
    { href: s.instagram, Icon: FaInstagram, label: "Instagram" },
    { href: s.telegram, Icon: FaTelegramPlane, label: "Telegram" },
  ].filter((x) => x.href);

  return (
    <>
      <PageHeader title={t("contact")} intro={t("contactIntro")} />
      <section className="mx-auto max-w-6xl px-5 py-16 grid gap-12 lg:grid-cols-[1fr_1.2fr] items-start">
        <div>
          <dl className="divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
            {rows.map(({ Icon, label, value, href, ltr, external }) => (
              <div key={label} className="flex gap-4 py-5">
                <Icon size={24} className="shrink-0 mt-0.5 text-[var(--blue)]" aria-hidden="true" />
                <div>
                  <dt className="text-sm text-[var(--ink-soft)]">{label}</dt>
                  <dd className="text-lg font-bold">
                    {href ? (
                      <a
                        href={href}
                        dir={ltr ? "ltr" : undefined}
                        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
                        className="hover:text-[var(--blue)] break-all"
                      >
                        {value}
                      </a>
                    ) : (
                      value
                    )}
                  </dd>
                </div>
              </div>
            ))}
          </dl>
          {socials.length > 0 && (
            <div className="mt-8">
              <h2 className="font-bold">{t("followUs")}</h2>
              <div className="mt-3 flex gap-3">
                {socials.map(({ href, Icon, label }) => (
                  <a
                    key={label}
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={label}
                    className="grid h-11 w-11 place-items-center rounded-full bg-[var(--ink)] text-white hover:bg-[var(--blue)]"
                  >
                    <Icon aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
        <div>
          <h2 className="display text-2xl mb-4">{t("findUs")}</h2>
          {map ? (
            <iframe
              title={t("findUs")}
              src={map}
              className="w-full aspect-[4/3] rounded-lg border border-[var(--rule)]"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          ) : (
            <div className="aspect-[4/3] rounded-lg bg-[var(--plate)] grid place-items-center p-8 text-center">
              <div>
                <MapPin size={40} className="mx-auto text-[var(--blue)]" aria-hidden="true" />
                <p className="mt-4 text-xl font-bold">{pick(s.address)}</p>
              </div>
            </div>
          )}
        </div>
      </section>
    </>
  );
}
