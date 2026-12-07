import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Menu, X, Phone, MessageCircle, MapPin, Clock, Mail } from "lucide-react";
import { FaFacebookF, FaInstagram, FaTelegramPlane } from "react-icons/fa";
import { LanguageProvider, LANGUAGES, useLang } from "./i18n";
import { useSite, whatsappLink, telLink } from "./api";
import { ColorBar } from "./components";
import "./site.css";

const NAV = [
  { to: "/", key: "home", end: true },
  { to: "/services", key: "services" },
  { to: "/pricing", key: "pricing" },
  { to: "/gallery", key: "gallery" },
  { to: "/blog", key: "blog" },
  { to: "/about", key: "about" },
  { to: "/contact", key: "contact" },
];

function LanguageSwitch({ className = "" }) {
  const { lang, setLang, t } = useLang();
  return (
    <div role="group" aria-label={t("language")} className={`inline-flex rounded-md border border-[var(--rule)] p-0.5 ${className}`}>
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          aria-pressed={lang === l.code}
          onClick={() => setLang(l.code)}
          className={`px-2.5 py-1 text-sm rounded font-bold transition-colors ${
            lang === l.code ? "bg-[var(--ink)] text-white" : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
          }`}
        >
          {l.code === "en" ? "EN" : l.label}
        </button>
      ))}
    </div>
  );
}

function PrimaryAction({ settings, className = "" }) {
  const { t } = useLang();
  const wa = whatsappLink(settings?.whatsapp);
  const tel = telLink(settings?.phone);
  const base = `inline-flex items-center justify-center gap-2 rounded-md bg-[var(--blue)] px-4 py-2.5 font-bold text-white hover:bg-[var(--ink)] transition-colors ${className}`;
  if (wa)
    return (
      <a href={wa} target="_blank" rel="noreferrer" className={base}>
        <MessageCircle size={18} aria-hidden="true" /> {t("whatsapp")}
      </a>
    );
  if (tel)
    return (
      <a href={tel} className={base}>
        <Phone size={18} aria-hidden="true" /> {t("callUs")}
      </a>
    );
  return (
    <Link to="/contact" className={base}>
      {t("getInTouch")}
    </Link>
  );
}

function Header({ settings }) {
  const { t, pick } = useLang();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const linkClass = ({ isActive }) =>
    `relative py-2 font-bold transition-colors ${
      isActive
        ? "text-[var(--ink)] after:absolute after:inset-x-0 after:-bottom-0.5 after:h-[3px] after:bg-[var(--cyan)]"
        : "text-[var(--ink-soft)] hover:text-[var(--ink)]"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-[var(--rule)]">
      <div className="mx-auto flex max-w-6xl items-center gap-6 px-5 h-[72px]">
        <Link to="/" className="flex items-center gap-3 shrink-0">
          <img src="/brand/gharb-mark.png" alt="" className="h-10 w-10" />
          <span className="display text-xl leading-none">{pick(settings?.companyName) || "Gharb CTP"}</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-6 ms-4" aria-label={t("menu")}>
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={linkClass}>
              {t(n.key)}
            </NavLink>
          ))}
        </nav>

        <div className="ms-auto hidden lg:flex items-center gap-4">
          <LanguageSwitch />
          <PrimaryAction settings={settings} />
        </div>

        <button
          type="button"
          className="ms-auto lg:hidden inline-flex h-11 w-11 items-center justify-center rounded-md border border-[var(--rule)]"
          aria-expanded={open}
          aria-controls="site-mobile-menu"
          aria-label={open ? t("closeMenu") : t("menu")}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {open && (
        <div id="site-mobile-menu" className="lg:hidden border-t border-[var(--rule)] bg-white">
          <nav className="mx-auto max-w-6xl px-5 py-4 flex flex-col" aria-label={t("menu")}>
            {NAV.map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.end}
                className={({ isActive }) =>
                  `py-3 border-b border-[var(--rule)] text-lg font-bold ${isActive ? "text-[var(--blue)]" : "text-[var(--ink)]"}`
                }
              >
                {t(n.key)}
              </NavLink>
            ))}
            <div className="flex flex-wrap items-center gap-4 pt-5">
              <LanguageSwitch />
              <PrimaryAction settings={settings} />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

function Footer({ settings }) {
  const { t, pick, formatPlain } = useLang();
  const year = formatPlain(new Date().getFullYear());
  const socials = [
    { href: settings?.facebook, Icon: FaFacebookF, label: "Facebook" },
    { href: settings?.instagram, Icon: FaInstagram, label: "Instagram" },
    { href: settings?.telegram, Icon: FaTelegramPlane, label: "Telegram" },
  ].filter((s) => s.href);

  return (
    <footer className="bg-[var(--ink)] text-white/85 mt-24">
      <ColorBar />
      <div className="mx-auto max-w-6xl px-5 py-14 grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <img src="/brand/gharb-mark.png" alt="" className="h-12 w-12" />
            <span className="display text-2xl text-white">{pick(settings?.companyName) || "Gharb CTP"}</span>
          </div>
          <p className="mt-4 measure text-white/70">{pick(settings?.tagline)}</p>
          {socials.length > 0 && (
            <div className="mt-6 flex gap-3" aria-label={t("followUs")}>
              {socials.map(({ href, Icon, label }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={label}
                  className="grid h-10 w-10 place-items-center rounded-full border border-white/25 hover:bg-white hover:text-[var(--ink)]"
                >
                  <Icon aria-hidden="true" />
                </a>
              ))}
            </div>
          )}
        </div>

        <nav aria-label={t("menu")} className="grid grid-cols-2 gap-x-6 gap-y-2 content-start">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="hover:text-white">
              {t(n.key)}
            </Link>
          ))}
        </nav>

        <ul className="space-y-3 text-white/80">
          {pick(settings?.address) && (
            <li className="flex gap-3">
              <MapPin size={20} className="shrink-0 mt-1 text-[var(--cyan)]" aria-hidden="true" />
              <span>{pick(settings.address)}</span>
            </li>
          )}
          {pick(settings?.hours) && (
            <li className="flex gap-3">
              <Clock size={20} className="shrink-0 mt-1 text-[var(--cyan)]" aria-hidden="true" />
              <span>{pick(settings.hours)}</span>
            </li>
          )}
          {settings?.phone && (
            <li className="flex gap-3">
              <Phone size={20} className="shrink-0 mt-1 text-[var(--cyan)]" aria-hidden="true" />
              <a href={telLink(settings.phone)} dir="ltr" className="hover:text-white">
                {settings.phone}
              </a>
            </li>
          )}
          {settings?.email && (
            <li className="flex gap-3">
              <Mail size={20} className="shrink-0 mt-1 text-[var(--cyan)]" aria-hidden="true" />
              <a href={`mailto:${settings.email}`} className="hover:text-white break-all">
                {settings.email}
              </a>
            </li>
          )}
        </ul>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-6xl px-5 py-5 flex flex-wrap items-center justify-between gap-3 text-sm text-white/60">
          <span>
            © {year} {pick(settings?.companyName) || "Gharb CTP"}. {t("rights")}
          </span>
          <Link to="/sign-in" className="hover:text-white">
            {t("staffSignIn")}
          </Link>
        </div>
      </div>
    </footer>
  );
}

function Shell() {
  const { lang, dir } = useLang();
  const { data } = useSite();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="site min-h-screen flex flex-col" lang={lang} dir={dir}>
      <Header settings={data?.settings} />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer settings={data?.settings} />
    </div>
  );
}

export default function SiteLayout() {
  return (
    <LanguageProvider>
      <Shell />
    </LanguageProvider>
  );
}

export { PrimaryAction };
