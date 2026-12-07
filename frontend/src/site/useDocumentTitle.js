import { useEffect } from "react";
import { useSite } from "./api";
import { useLang } from "./i18n";

/** Sets the browser tab title to "<title> | <company name>". */
export default function useDocumentTitle(title, { suffix = true } = {}) {
  const { data } = useSite();
  const { pick } = useLang();
  const company = pick(data?.settings?.companyName) || "Gharb CTP";

  useEffect(() => {
    if (!title) {
      document.title = company;
      return;
    }
    document.title = suffix ? `${title} | ${company}` : title;
  }, [title, company, suffix]);
}
