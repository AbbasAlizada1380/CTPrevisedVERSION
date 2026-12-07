import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { useLang } from "../i18n";
import { useSite, imageUrl } from "../api";
import { PageHeader, LoadError, PageSkeleton, EmptyNote } from "../components";
import useDocumentTitle from "../useDocumentTitle";

function Lightbox({ items, index, onClose, onMove }) {
  const { t, pick, dir } = useLang();
  const closeRef = useRef(null);
  const item = items[index];

  useEffect(() => {
    closeRef.current?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") onMove(dir === "rtl" ? -1 : 1);
      if (e.key === "ArrowLeft") onMove(dir === "rtl" ? 1 : -1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, onMove, dir]);

  const PrevIcon = dir === "rtl" ? ChevronRight : ChevronLeft;
  const NextIcon = dir === "rtl" ? ChevronLeft : ChevronRight;

  return (
    <div
      className="lightbox-backdrop fixed inset-0 z-50 flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={pick(item.title) || t("gallery")}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="flex justify-end p-4">
        <button ref={closeRef} type="button" onClick={onClose} aria-label={t("close")} className="grid h-11 w-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20">
          <X size={22} />
        </button>
      </div>
      <div className="flex-1 flex items-center justify-center gap-3 px-3 pb-6 min-h-0" onClick={(e) => e.target === e.currentTarget && onClose()}>
        {items.length > 1 && (
          <button type="button" onClick={() => onMove(-1)} aria-label={t("previous")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20">
            <PrevIcon size={26} />
          </button>
        )}
        <figure className="max-h-full max-w-5xl flex flex-col items-center min-h-0">
          <img src={imageUrl(item.image)} alt={pick(item.title)} className="max-h-[78vh] w-auto object-contain rounded" />
          {pick(item.title) && <figcaption className="mt-4 text-white/85 text-center">{pick(item.title)}</figcaption>}
        </figure>
        {items.length > 1 && (
          <button type="button" onClick={() => onMove(1)} aria-label={t("next")} className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20">
            <NextIcon size={26} />
          </button>
        )}
      </div>
    </div>
  );
}

export default function GalleryPage() {
  const { t, pick } = useLang();
  const { data, isLoading, isError, refetch } = useSite();
  const [open, setOpen] = useState(null);
  const lastTrigger = useRef(null);
  useDocumentTitle(t("gallery"));

  const items = (data?.gallery || []).filter((g) => g.image);
  const move = useCallback((step) => setOpen((i) => (i + step + items.length) % items.length), [items.length]);
  const close = useCallback(() => {
    setOpen(null);
    lastTrigger.current?.focus();
  }, []);

  if (isLoading) return <PageSkeleton />;
  if (isError || !data) return <LoadError onRetry={refetch} />;

  return (
    <>
      <PageHeader title={t("gallery")} />
      <section className="mx-auto max-w-6xl px-5 py-16">
        {items.length === 0 ? (
          <EmptyNote>{t("emptyGallery")}</EmptyNote>
        ) : (
          <ul className="columns-1 sm:columns-2 lg:columns-3 gap-5 [&>li]:mb-5">
            {items.map((g, i) => (
              <li key={g.id} className="break-inside-avoid">
                <button
                  type="button"
                  onClick={(e) => {
                    lastTrigger.current = e.currentTarget;
                    setOpen(i);
                  }}
                  className="group block w-full text-start"
                >
                  <img
                    src={imageUrl(g.image)}
                    alt={pick(g.title)}
                    loading="lazy"
                    className="w-full rounded-md bg-[var(--plate)] transition-opacity group-hover:opacity-90"
                  />
                  {pick(g.title) && <span className="mt-2 block text-[var(--ink-soft)]">{pick(g.title)}</span>}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
      {open != null && items[open] && <Lightbox items={items} index={open} onClose={close} onMove={move} />}
    </>
  );
}
