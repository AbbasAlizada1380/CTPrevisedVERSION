import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { RegMark } from "../components";
import useDocumentTitle from "../useDocumentTitle";

export default function NotFoundPage() {
  const { t } = useLang();
  useDocumentTitle(t("notFoundTitle"));
  return (
    <section className="mx-auto max-w-6xl px-5 py-28">
      <div className="relative inline-block p-6">
        <RegMark style={{ top: 0, insetInlineStart: 0 }} />
        <RegMark style={{ bottom: 0, insetInlineEnd: 0 }} />
        <h1 className="display text-4xl md:text-6xl">{t("notFoundTitle")}</h1>
      </div>
      <p className="mt-6 text-lg text-[var(--ink-soft)] measure">{t("notFoundText")}</p>
      <Link to="/" className="mt-8 inline-flex rounded-md bg-[var(--ink)] px-5 py-3 font-bold text-white hover:bg-[var(--blue)]">
        {t("goHome")}
      </Link>
    </section>
  );
}
