import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export const LANGUAGES = [
  { code: "fa", label: "دری", dir: "rtl", locale: "fa-AF" },
  { code: "ps", label: "پښتو", dir: "rtl", locale: "ps-AF" },
  { code: "en", label: "English", dir: "ltr", locale: "en-GB" },
];

const STRINGS = {
  home: { fa: "خانه", ps: "کور", en: "Home" },
  services: { fa: "خدمات", ps: "خدمتونه", en: "Services" },
  pricing: { fa: "قیمت‌ها", ps: "بیې", en: "Prices" },
  gallery: { fa: "نمونه کارها", ps: "د کار بېلګې", en: "Our work" },
  about: { fa: "درباره ما", ps: "زموږ په اړه", en: "About" },
  contact: { fa: "تماس", ps: "اړیکه", en: "Contact" },
  blog: { fa: "مقاله‌ها", ps: "لیکنې", en: "Articles" },
  staffSignIn: { fa: "ورود کارمندان", ps: "د کارکوونکو ننوتل", en: "Staff sign-in" },
  menu: { fa: "منو", ps: "مینو", en: "Menu" },
  closeMenu: { fa: "بستن منو", ps: "مینو بندول", en: "Close menu" },
  language: { fa: "زبان", ps: "ژبه", en: "Language" },
  callUs: { fa: "تماس بگیرید", ps: "زنګ ووهئ", en: "Call us" },
  whatsapp: { fa: "پیام در واتس‌اپ", ps: "په واټس‌اپ پیغام", en: "Message on WhatsApp" },
  getInTouch: { fa: "با ما در تماس شوید", ps: "له موږ سره اړیکه ونیسئ", en: "Get in touch" },
  seePrices: { fa: "دیدن قیمت‌ها", ps: "بیې وګورئ", en: "See prices" },
  allServices: { fa: "همه خدمات", ps: "ټول خدمتونه", en: "All services" },
  whatWeDo: { fa: "کاری که انجام می‌دهیم", ps: "هغه کار چې موږ یې کوو", en: "What we do" },
  plateSizes: { fa: "اندازه‌های پلیت", ps: "د پلیټ اندازې", en: "Plate sizes" },
  plateSizesIntro: {
    fa: "هر مستطیل به تناسب واقعی اندازه پلیت کشیده شده است.",
    ps: "هر مستطیل د پلیټ د اصلي اندازې په تناسب انځور شوی.",
    en: "Each rectangle is drawn to the real proportions of the plate.",
  },
  priceOnRequest: { fa: "قیمت را بپرسید", ps: "بیه وپوښتئ", en: "Ask for price" },
  pricesNote: {
    fa: "قیمت‌ها برای هر پلیت است. برای سفارش‌های عمده با ما تماس بگیرید.",
    ps: "بیې د هر پلیټ لپاره دي. د لویو فرمایشونو لپاره له موږ سره اړیکه ونیسئ.",
    en: "Prices are per plate. Contact us for bulk orders.",
  },
  size: { fa: "اندازه", ps: "اندازه", en: "Size" },
  price: { fa: "قیمت", ps: "بیه", en: "Price" },
  note: { fa: "توضیح", ps: "یادونه", en: "Note" },
  mm: { fa: "میلی‌متر", ps: "ملي‌متره", en: "mm" },
  recentWork: { fa: "کارهای اخیر", ps: "وروستي کارونه", en: "Recent work" },
  viewGallery: { fa: "دیدن همه نمونه‌ها", ps: "ټولې بېلګې وګورئ", en: "View all work" },
  latestArticles: { fa: "تازه‌ترین مقاله‌ها", ps: "وروستۍ لیکنې", en: "Latest articles" },
  allArticles: { fa: "همه مقاله‌ها", ps: "ټولې لیکنې", en: "All articles" },
  readArticle: { fa: "خواندن مقاله", ps: "لیکنه ولولئ", en: "Read article" },
  backToArticles: { fa: "بازگشت به مقاله‌ها", ps: "لیکنو ته بېرته", en: "Back to articles" },
  moreAboutUs: { fa: "بیشتر درباره ما", ps: "زموږ په اړه نور", en: "More about us" },
  address: { fa: "آدرس", ps: "پته", en: "Address" },
  hours: { fa: "ساعات کاری", ps: "د کار وخت", en: "Opening hours" },
  phone: { fa: "تلفن", ps: "تلیفون", en: "Phone" },
  email: { fa: "ایمیل", ps: "برېښنالیک", en: "Email" },
  followUs: { fa: "ما را دنبال کنید", ps: "موږ تعقیب کړئ", en: "Follow us" },
  findUs: { fa: "موقعیت ما", ps: "زموږ ځای", en: "Find us" },
  contactIntro: {
    fa: "فایل یا سؤال خود را بفرستید؛ معمولاً در همان ساعت پاسخ می‌دهیم.",
    ps: "خپل فایل یا پوښتنه راولېږئ؛ معمولاً په همغه ساعت کې ځواب درکوو.",
    en: "Send your file or question. We usually reply within the hour.",
  },
  emptyGallery: {
    fa: "هنوز تصویری اضافه نشده است.",
    ps: "تر اوسه هېڅ انځور نه دی اضافه شوی.",
    en: "No photos have been added yet.",
  },
  emptyPosts: {
    fa: "هنوز مقاله‌ای منتشر نشده است.",
    ps: "تر اوسه هېڅ لیکنه نه ده خپره شوې.",
    en: "No articles have been published yet.",
  },
  emptyServices: {
    fa: "فهرست خدمات به‌زودی اضافه می‌شود.",
    ps: "د خدمتونو لړلیک ډېر ژر اضافه کېږي.",
    en: "The list of services is coming soon.",
  },
  emptyPrices: {
    fa: "برای قیمت‌ها با ما تماس بگیرید.",
    ps: "د بیو لپاره له موږ سره اړیکه ونیسئ.",
    en: "Contact us for prices.",
  },
  loadError: {
    fa: "صفحه بارگیری نشد. اتصال اینترنت را بررسی کنید و دوباره امتحان کنید.",
    ps: "پاڼه پورته نه شوه. خپل انټرنېټ وګورئ او بیا هڅه وکړئ.",
    en: "The page didn't load. Check your connection and try again.",
  },
  tryAgain: { fa: "دوباره امتحان کنید", ps: "بیا هڅه وکړئ", en: "Try again" },
  notFoundTitle: { fa: "این صفحه وجود ندارد", ps: "دا پاڼه نشته", en: "This page doesn't exist" },
  notFoundText: {
    fa: "شاید آدرس اشتباه تایپ شده یا صفحه حذف شده باشد.",
    ps: "کېدای شي پته غلطه لیکل شوې وي یا پاڼه لرې شوې وي.",
    en: "The address may be mistyped, or the page was removed.",
  },
  goHome: { fa: "رفتن به صفحه اصلی", ps: "اصلي پاڼې ته تګ", en: "Go to the home page" },
  close: { fa: "بستن", ps: "بندول", en: "Close" },
  previous: { fa: "قبلی", ps: "مخکینی", en: "Previous" },
  next: { fa: "بعدی", ps: "بل", en: "Next" },
  showSlide: { fa: "نمایش اسلاید", ps: "سلایډ ښودل", en: "Show slide" },
  page: { fa: "صفحه", ps: "پاڼه", en: "Page" },
  of: { fa: "از", ps: "له", en: "of" },
  rights: { fa: "همه حقوق محفوظ است.", ps: "ټول حقونه خوندي دي.", en: "All rights reserved." },
};

const STORAGE_KEY = "site-lang";
const LanguageContext = createContext(null);

const readInitial = () => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (LANGUAGES.some((l) => l.code === saved)) return saved;
  } catch {
    /* storage unavailable */
  }
  return "fa";
};

export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(readInitial);
  const meta = LANGUAGES.find((l) => l.code === lang) || LANGUAGES[0];

  const setLang = useCallback((code) => {
    setLangState(code);
    try {
      localStorage.setItem(STORAGE_KEY, code);
    } catch {
      /* ignore */
    }
  }, []);

  // Keep <html lang/dir> in step while the public site is open; restore on leave.
  useEffect(() => {
    const html = document.documentElement;
    const prev = { lang: html.lang, dir: html.dir };
    html.lang = lang;
    html.dir = meta.dir;
    return () => {
      html.lang = prev.lang || "fa";
      html.dir = prev.dir || "rtl";
    };
  }, [lang, meta.dir]);

  const value = useMemo(() => {
    const t = (key) => STRINGS[key]?.[lang] ?? STRINGS[key]?.fa ?? key;
    /** Pick the visitor's language from a { fa, ps, en } object, falling back to Dari, then English. */
    const pick = (obj) => {
      if (!obj) return "";
      if (typeof obj === "string") return obj;
      return obj[lang] || obj.fa || obj.en || obj.ps || "";
    };
    const nf = new Intl.NumberFormat(meta.locale);
    const nfPlain = new Intl.NumberFormat(meta.locale, { useGrouping: false });
    const formatNumber = (n) => (n == null || n === "" ? "" : nf.format(Number(n)));
    /** Digits in the visitor's script without thousands separators (sizes, years). */
    const formatPlain = (n) => (n == null || n === "" ? "" : nfPlain.format(Number(n)));
    const formatDate = (d) => {
      if (!d) return "";
      try {
        return new Intl.DateTimeFormat(meta.locale, { year: "numeric", month: "long", day: "numeric" }).format(new Date(d));
      } catch {
        return new Date(d).toLocaleDateString();
      }
    };
    return { lang, setLang, dir: meta.dir, locale: meta.locale, t, pick, formatNumber, formatPlain, formatDate };
  }, [lang, setLang, meta]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLang = () => {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used inside <LanguageProvider>");
  return ctx;
};
