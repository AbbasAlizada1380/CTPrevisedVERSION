import { Link } from "react-router-dom";
import { Layers, Clock, Grid3x3, ScanLine, CheckCircle2, Printer, Palette, Truck, FileCheck2, RefreshCw } from "lucide-react";
import { useLang } from "./i18n";
import { imageUrl } from "./api";

export const SERVICE_ICONS = {
  plate: ScanLine,
  check: FileCheck2,
  layers: Layers,
  grid: Grid3x3,
  clock: Clock,
  printer: Printer,
  palette: Palette,
  truck: Truck,
  done: CheckCircle2,
};

export function ColorBar({ className = "" }) {
  return (
    <div className={`colorbar ${className}`} aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <span key={i} />
      ))}
    </div>
  );
}

export function RegMark({ style }) {
  return (
    <svg className="regmark" style={style} viewBox="0 0 26 26" aria-hidden="true">
      <circle cx="13" cy="13" r="7" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <line x1="13" y1="0" x2="13" y2="26" stroke="currentColor" strokeWidth="1.2" />
      <line x1="0" y1="13" x2="26" y2="13" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  );
}

/**
 * An offset plate drawn in its real proportions, with registration marks
 * outside the corners and a colour bar along the gripper edge.
 */
export function PlateFigure({ image, animate = false, width = 1030, height = 820, children }) {
  const pad = 22;
  return (
    <div className="relative" style={{ padding: pad }}>
      <RegMark style={{ top: 0, insetInlineStart: 0 }} />
      <RegMark style={{ top: 0, insetInlineEnd: 0 }} />
      <RegMark style={{ bottom: 0, insetInlineStart: 0 }} />
      <RegMark style={{ bottom: 0, insetInlineEnd: 0 }} />
      <div className={`plate ${animate ? "plate--animate" : ""}`} style={{ aspectRatio: `${width} / ${height}` }}>
        <div className="plate__exposure">
          {image ? (
            <>
              <img className="plate__image" src={image} alt="" />
              <div className="plate__tint" />
            </>
          ) : (
            <div className="absolute inset-0 grid place-items-center">
              <img src="/brand/gharb-mark.png" alt="" className="w-[38%] opacity-90 drop-shadow-sm" />
            </div>
          )}
          {children}
        </div>
        <div className="plate__laser" aria-hidden="true" />
        <ColorBar className="absolute bottom-0 inset-x-0 !h-[6%] max-h-4" />
      </div>
    </div>
  );
}

/** Rectangle scaled to the largest plate so sizes can be compared at a glance. */
export function SizeDiagram({ widthMm, heightMm, maxMm = 1030, maxPx = 220 }) {
  const w = Math.max(24, Math.round(((widthMm || maxMm) / maxMm) * maxPx));
  const h = Math.max(18, Math.round(((heightMm || maxMm * 0.8) / maxMm) * maxPx));
  return <div className="size-plate" style={{ width: w, height: h }} aria-hidden="true" />;
}

export function SectionHeading({ title, intro, action }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
      <div>
        <h2 className="display text-3xl md:text-4xl">{title}</h2>
        {intro && <p className="mt-3 text-[var(--ink-soft)] measure">{intro}</p>}
      </div>
      {action}
    </div>
  );
}

export function TextLink({ to, children }) {
  return (
    <Link
      to={to}
      className="font-bold text-[var(--blue)] underline decoration-2 underline-offset-[6px] decoration-[var(--cyan)] hover:decoration-[var(--blue)]"
    >
      {children}
    </Link>
  );
}

/** Paragraphs from plain text (blank line = new paragraph, single newline = line break). */
export function Paragraphs({ text, className = "" }) {
  if (!text) return null;
  return (
    <div className={`prose-site ${className}`}>
      {text.split(/\n\s*\n/).map((para, i) => (
        <p key={i}>
          {para.split("\n").map((line, j, arr) => (
            <span key={j}>
              {line}
              {j < arr.length - 1 && <br />}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}

export function PageHeader({ title, intro }) {
  return (
    <header className="bg-[var(--plate)]">
      <div className="mx-auto max-w-6xl px-5 pt-14 pb-12 md:pt-20 md:pb-16">
        <h1 className="display text-4xl md:text-6xl">{title}</h1>
        {intro && <p className="mt-5 text-lg text-[var(--ink-soft)] measure">{intro}</p>}
      </div>
      <ColorBar />
    </header>
  );
}

export function LoadError({ onRetry }) {
  const { t } = useLang();
  return (
    <div className="mx-auto max-w-6xl px-5 py-24" role="alert">
      <p className="text-lg measure">{t("loadError")}</p>
      <button
        type="button"
        onClick={onRetry}
        className="mt-6 inline-flex items-center gap-2 rounded-md bg-[var(--ink)] px-5 py-3 font-bold text-white hover:bg-[var(--blue)]"
      >
        <RefreshCw size={18} aria-hidden="true" />
        {t("tryAgain")}
      </button>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-20 animate-pulse" aria-busy="true">
      <div className="h-12 w-2/3 rounded bg-[var(--plate)]" />
      <div className="mt-6 h-5 w-1/2 rounded bg-[var(--plate)]" />
      <div className="mt-16 grid gap-6 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-40 rounded bg-[var(--plate)]" />
        ))}
      </div>
    </div>
  );
}

export function EmptyNote({ children }) {
  return <p className="border-s-4 border-[var(--cyan)] ps-4 py-2 text-[var(--ink-soft)]">{children}</p>;
}

/** Price label in the visitor's language, or "Ask for price". */
export function usePriceLabel() {
  const { t, formatNumber, pick } = useLang();
  return (item) => {
    if (item.price == null || item.price === "") return t("priceOnRequest");
    const currency = item.currency === "AFN" ? { fa: "افغانی", ps: "افغانۍ", en: "AFN" } : item.currency;
    return `${formatNumber(item.price)} ${pick(currency)}`;
  };
}

/** "1030 × 820 mm" in the visitor's digits (falls back to the item's name). */
export function useSizeLabel() {
  const { t, formatPlain, pick } = useLang();
  return (item) =>
    item.widthMm && item.heightMm
      ? `${formatPlain(item.widthMm)} × ${formatPlain(item.heightMm)} ${t("mm")}`
      : pick(item.name);
}

export { imageUrl };
