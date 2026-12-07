import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import Swal from "sweetalert2";
import { ExternalLink, Pencil, Plus, Trash2, X, ImageOff, Eye, EyeOff } from "lucide-react";
import useLiveRefresh from "../../../../realtime/useLiveRefresh";

const BASE_URL = import.meta.env.VITE_BASE_URL;
const API = `${BASE_URL}/site`;
const img = (file) => (file ? `${BASE_URL}/uploads/${encodeURIComponent(file)}` : null);

const LANGS = [
  { code: "fa", label: "دری", dir: "rtl" },
  { code: "ps", label: "پښتو", dir: "rtl" },
  { code: "en", label: "English", dir: "ltr" },
];

const ICON_OPTIONS = [
  { value: "plate", label: "پلیت / لیزر" },
  { value: "check", label: "بررسی فایل" },
  { value: "layers", label: "لایه‌ها / رنگ" },
  { value: "grid", label: "چیدمان" },
  { value: "clock", label: "زمان" },
  { value: "printer", label: "ماشین چاپ" },
  { value: "palette", label: "پالت رنگ" },
  { value: "truck", label: "تحویل" },
  { value: "done", label: "تأیید" },
];

/** Field types: i18n (one line per language), i18nText (textarea per language),
 *  text, number, checkbox, select, image, date */
const SECTIONS = {
  slides: {
    label: "اسلایدهای صفحه اول",
    help: "عنوان و متن بزرگ بالای صفحه اول. اگر عکس بگذارید، روی پلیت نمایش داده می‌شود.",
    title: (i) => i.title?.fa,
    fields: [
      { name: "title", type: "i18n", label: "عنوان" },
      { name: "subtitle", type: "i18nText", label: "متن زیر عنوان" },
      { name: "image", type: "image", label: "عکس (اختیاری)" },
      { name: "sortOrder", type: "number", label: "ترتیب" },
      { name: "isActive", type: "checkbox", label: "نمایش در سایت" },
    ],
  },
  services: {
    label: "خدمات",
    help: "خدماتی که در صفحه اول و صفحه خدمات نمایش داده می‌شوند.",
    title: (i) => i.title?.fa,
    fields: [
      { name: "title", type: "i18n", label: "نام خدمت" },
      { name: "description", type: "i18nText", label: "توضیح" },
      { name: "icon", type: "select", label: "آیکن", options: ICON_OPTIONS },
      { name: "image", type: "image", label: "عکس (اختیاری)" },
      { name: "sortOrder", type: "number", label: "ترتیب" },
      { name: "isActive", type: "checkbox", label: "نمایش در سایت" },
    ],
  },
  prices: {
    label: "قیمت‌ها و اندازه پلیت",
    help: "قیمت را خالی بگذارید تا در سایت «قیمت را بپرسید» نوشته شود.",
    title: (i) => (i.widthMm && i.heightMm ? `${i.widthMm} × ${i.heightMm} mm` : i.name?.fa),
    fields: [
      { name: "widthMm", type: "number", label: "عرض (میلی‌متر)" },
      { name: "heightMm", type: "number", label: "ارتفاع (میلی‌متر)" },
      { name: "price", type: "number", label: "قیمت", step: "0.01" },
      { name: "currency", type: "select", label: "واحد پول", options: [{ value: "AFN", label: "افغانی" }, { value: "USD", label: "دالر" }] },
      { name: "name", type: "i18n", label: "نام (اختیاری)" },
      { name: "unit", type: "i18n", label: "واحد (مثلاً: هر پلیت)" },
      { name: "note", type: "i18n", label: "توضیح (مثلاً: سوراخ‌دار)" },
      { name: "sortOrder", type: "number", label: "ترتیب" },
      { name: "isActive", type: "checkbox", label: "نمایش در سایت" },
    ],
  },
  gallery: {
    label: "نمونه کارها",
    help: "عکس کارهای چاپ‌شده. عکس‌های افقی یا عمودی هر دو درست نمایش داده می‌شوند.",
    title: (i) => i.title?.fa || "بدون عنوان",
    fields: [
      { name: "image", type: "image", label: "عکس", required: true },
      { name: "title", type: "i18n", label: "عنوان (اختیاری)" },
      { name: "sortOrder", type: "number", label: "ترتیب" },
      { name: "isActive", type: "checkbox", label: "نمایش در سایت" },
    ],
  },
  posts: {
    label: "مقاله‌ها",
    help: "برای پاراگراف جدید یک خط خالی بگذارید.",
    title: (i) => i.title?.fa,
    fields: [
      { name: "title", type: "i18n", label: "عنوان" },
      { name: "excerpt", type: "i18nText", label: "خلاصه", rows: 2 },
      { name: "body", type: "i18nText", label: "متن مقاله", rows: 10 },
      { name: "image", type: "image", label: "عکس (اختیاری)" },
      { name: "slug", type: "text", label: "آدرس صفحه (انگلیسی، اختیاری)", dir: "ltr", placeholder: "how-to-prepare-files" },
      { name: "publishedAt", type: "date", label: "تاریخ انتشار" },
      { name: "isPublished", type: "checkbox", label: "منتشر شود" },
    ],
  },
};

const SETTINGS_FIELDS = [
  { name: "companyName", type: "i18n", label: "نام شرکت" },
  { name: "tagline", type: "i18n", label: "شعار (عنوان صفحه اول)" },
  { name: "heroText", type: "i18nText", label: "متن معرفی کوتاه", rows: 3 },
  { name: "aboutTitle", type: "i18n", label: "عنوان درباره ما" },
  { name: "about", type: "i18nText", label: "متن درباره ما", rows: 6 },
  { name: "address", type: "i18n", label: "آدرس" },
  { name: "hours", type: "i18n", label: "ساعات کاری" },
  { name: "phone", type: "text", label: "شماره تلفن", dir: "ltr", placeholder: "+93 7XX XXX XXX" },
  { name: "whatsapp", type: "text", label: "شماره واتس‌اپ", dir: "ltr", placeholder: "+93 7XX XXX XXX" },
  { name: "email", type: "text", label: "ایمیل", dir: "ltr" },
  { name: "mapEmbedUrl", type: "text", label: "لینک نقشه گوگل (Embed)", dir: "ltr", placeholder: "https://www.google.com/maps/embed?..." },
  { name: "facebook", type: "text", label: "فیسبوک", dir: "ltr" },
  { name: "instagram", type: "text", label: "اینستاگرام", dir: "ltr" },
  { name: "telegram", type: "text", label: "تلگرام", dir: "ltr" },
];

const emptyI18n = () => ({ fa: "", ps: "", en: "" });

const blankFor = (fields) =>
  Object.fromEntries(
    fields.map((f) => [
      f.name,
      f.type === "i18n" || f.type === "i18nText" ? emptyI18n() : f.type === "checkbox" ? true : f.name === "currency" ? "AFN" : "",
    ])
  );

const errMsg = (e, fallback) => e?.response?.data?.message || fallback;

// ------------------------------------------------------------
// Form controls
// ------------------------------------------------------------

const inputCls =
  "w-full rounded-md border border-gray-300 px-3 py-2 focus:border-cyan-600 focus:outline-none focus:ring-2 focus:ring-cyan-200";

function I18nField({ field, value, onChange }) {
  const v = value || emptyI18n();
  const multi = field.type === "i18nText";
  return (
    <fieldset className="md:col-span-2">
      <legend className="mb-2 font-semibold text-gray-800">{field.label}</legend>
      <div className={`grid gap-3 ${multi ? "" : "md:grid-cols-3"}`}>
        {LANGS.map((l) => (
          <label key={l.code} className="block">
            <span className="mb-1 inline-block rounded bg-gray-100 px-2 text-xs font-semibold text-gray-600">{l.label}</span>
            {multi ? (
              <textarea
                dir={l.dir}
                lang={l.code}
                rows={field.rows || 3}
                className={inputCls}
                value={v[l.code] || ""}
                onChange={(e) => onChange({ ...v, [l.code]: e.target.value })}
              />
            ) : (
              <input
                dir={l.dir}
                lang={l.code}
                className={inputCls}
                value={v[l.code] || ""}
                onChange={(e) => onChange({ ...v, [l.code]: e.target.value })}
              />
            )}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Field({ field, value, onChange, imageState, setImageState }) {
  if (field.type === "i18n" || field.type === "i18nText") return <I18nField field={field} value={value} onChange={onChange} />;

  if (field.type === "checkbox")
    return (
      <label className="flex items-center gap-2 self-end py-2">
        <input type="checkbox" className="h-5 w-5 accent-cyan-700" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        <span className="font-semibold text-gray-800">{field.label}</span>
      </label>
    );

  if (field.type === "select")
    return (
      <label className="block">
        <span className="mb-1 block font-semibold text-gray-800">{field.label}</span>
        <select className={inputCls} value={value ?? ""} onChange={(e) => onChange(e.target.value)}>
          {field.options.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    );

  if (field.type === "image") {
    const preview = imageState.file ? URL.createObjectURL(imageState.file) : imageState.remove ? null : img(value);
    return (
      <div className="md:col-span-2">
        <span className="mb-1 block font-semibold text-gray-800">{field.label}</span>
        <div className="flex flex-wrap items-center gap-4">
          <div className="grid h-24 w-32 place-items-center overflow-hidden rounded-md border border-dashed border-gray-300 bg-gray-50">
            {preview ? <img src={preview} alt="" className="h-full w-full object-cover" /> : <ImageOff className="text-gray-400" />}
          </div>
          <label className="cursor-pointer rounded-md border border-gray-300 px-3 py-2 font-semibold hover:bg-gray-50">
            انتخاب عکس
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="sr-only"
              onChange={(e) => setImageState({ file: e.target.files?.[0] || null, remove: false })}
            />
          </label>
          {(preview || value) && (
            <button
              type="button"
              className="rounded-md px-3 py-2 font-semibold text-red-600 hover:bg-red-50"
              onClick={() => setImageState({ file: null, remove: true })}
            >
              حذف عکس
            </button>
          )}
          <span className="text-sm text-gray-500">JPG، PNG یا WEBP، حداکثر ۸ مگابایت</span>
        </div>
      </div>
    );
  }

  return (
    <label className="block">
      <span className="mb-1 block font-semibold text-gray-800">{field.label}</span>
      <input
        type={field.type === "number" ? "number" : field.type === "date" ? "date" : "text"}
        step={field.step}
        dir={field.dir}
        placeholder={field.placeholder}
        className={inputCls}
        value={value ?? ""}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

// ------------------------------------------------------------
// Settings tab
// ------------------------------------------------------------

function SettingsPanel() {
  const [values, setValues] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/settings`);
      setValues(data);
    } catch (e) {
      toast.error(errMsg(e, "بارگیری تنظیمات ناموفق بود."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const { data } = await axios.put(`${API}/settings`, values);
      setValues(data);
      toast.success("تنظیمات ذخیره شد.");
    } catch (err) {
      toast.error(errMsg(err, "ذخیره تنظیمات ناموفق بود."));
    } finally {
      setSaving(false);
    }
  };

  if (!values) return <p className="p-6 text-gray-500">در حال بارگیری…</p>;

  return (
    <form onSubmit={save} className="rounded-lg bg-white p-6 shadow-sm">
      <div className="grid gap-5 md:grid-cols-2">
        {SETTINGS_FIELDS.map((f) => (
          <Field key={f.name} field={f} value={values[f.name]} onChange={(v) => setValues((s) => ({ ...s, [f.name]: v }))} />
        ))}
      </div>
      <div className="mt-6 flex justify-end">
        <button disabled={saving} className="rounded-md bg-cyan-700 px-6 py-2.5 font-semibold text-white hover:bg-cyan-800 disabled:opacity-60">
          {saving ? "در حال ذخیره…" : "ذخیره تنظیمات"}
        </button>
      </div>
    </form>
  );
}

// ------------------------------------------------------------
// List + editor for slides, services, prices, gallery, posts
// ------------------------------------------------------------

function Editor({ sectionKey, section, item, onClose, onSaved }) {
  const [values, setValues] = useState(() => {
    const base = blankFor(section.fields);
    if (!item) return base;
    const v = { ...base, ...item };
    if (v.publishedAt) v.publishedAt = String(v.publishedAt).slice(0, 10);
    if (v.price != null) v.price = String(Number(v.price));
    return v;
  });
  const [imageState, setImageState] = useState({ file: null, remove: false });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = async (e) => {
    e.preventDefault();
    const needsImage = section.fields.find((f) => f.type === "image" && f.required);
    if (needsImage && !imageState.file && (imageState.remove || !item?.image)) {
      toast.error("لطفاً یک عکس انتخاب کنید.");
      return;
    }
    const form = new FormData();
    for (const f of section.fields) {
      if (f.type === "image") continue;
      const v = values[f.name];
      if (f.type === "i18n" || f.type === "i18nText") form.append(f.name, JSON.stringify(v || emptyI18n()));
      else if (f.type === "checkbox") form.append(f.name, v ? "true" : "false");
      else form.append(f.name, v ?? "");
    }
    if (imageState.file) form.append("image", imageState.file);
    if (imageState.remove) form.append("removeImage", "true");

    setSaving(true);
    try {
      if (item) await axios.put(`${API}/${sectionKey}/${item.id}`, form);
      else await axios.post(`${API}/${sectionKey}`, form);
      toast.success("ذخیره شد.");
      onSaved();
    } catch (err) {
      toast.error(errMsg(err, "ذخیره ناموفق بود."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={submit} className="flex h-full w-full max-w-3xl flex-col bg-white shadow-xl" role="dialog" aria-modal="true">
        <div className="flex items-center justify-between border-b px-6 py-4">
          <h3 className="text-lg font-bold">{item ? "ویرایش" : "افزودن"} · {section.label}</h3>
          <button type="button" onClick={onClose} className="rounded p-2 hover:bg-gray-100" aria-label="بستن">
            <X />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5 custom-scrollbar">
          <div className="grid gap-5 md:grid-cols-2">
            {section.fields.map((f) => (
              <Field
                key={f.name}
                field={f}
                value={values[f.name]}
                onChange={(v) => setValues((s) => ({ ...s, [f.name]: v }))}
                imageState={imageState}
                setImageState={setImageState}
              />
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-3 border-t px-6 py-4">
          <button type="button" onClick={onClose} className="rounded-md px-5 py-2.5 font-semibold hover:bg-gray-100">
            لغو
          </button>
          <button disabled={saving} className="rounded-md bg-cyan-700 px-6 py-2.5 font-semibold text-white hover:bg-cyan-800 disabled:opacity-60">
            {saving ? "در حال ذخیره…" : "ذخیره"}
          </button>
        </div>
      </form>
    </div>
  );
}

function ResourcePanel({ sectionKey }) {
  const section = SECTIONS[sectionKey];
  const [items, setItems] = useState(null);
  const [editing, setEditing] = useState(undefined); // undefined = closed, null = new, object = edit

  const load = useCallback(async () => {
    try {
      const { data } = await axios.get(`${API}/${sectionKey}`);
      setItems(data);
    } catch (e) {
      toast.error(errMsg(e, "بارگیری ناموفق بود."));
      setItems([]);
    }
  }, [sectionKey]);

  useEffect(() => {
    setItems(null);
    load();
  }, [load]);

  // Another admin edited the website: refresh the list
  useLiveRefresh(["site"], load);

  const toggle = async (item) => {
    const key = sectionKey === "posts" ? "isPublished" : "isActive";
    try {
      await axios.put(`${API}/${sectionKey}/${item.id}`, { [key]: !item[key] });
      load();
    } catch (e) {
      toast.error(errMsg(e, "تغییر وضعیت ناموفق بود."));
    }
  };

  const remove = async (item) => {
    const res = await Swal.fire({
      title: "حذف شود؟",
      text: `«${section.title(item) || ""}» برای همیشه حذف می‌شود.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      confirmButtonText: "بله، حذف شود",
      cancelButtonText: "لغو",
    });
    if (!res.isConfirmed) return;
    try {
      await axios.delete(`${API}/${sectionKey}/${item.id}`);
      toast.success("حذف شد.");
      load();
    } catch (e) {
      toast.error(errMsg(e, "حذف ناموفق بود."));
    }
  };

  const hasImage = section.fields.some((f) => f.type === "image");

  return (
    <div className="rounded-lg bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4">
        <p className="text-gray-600">{section.help}</p>
        <button onClick={() => setEditing(null)} className="inline-flex items-center gap-2 rounded-md bg-cyan-700 px-4 py-2 font-semibold text-white hover:bg-cyan-800">
          <Plus size={18} /> افزودن
        </button>
      </div>

      {items == null ? (
        <p className="p-6 text-gray-500">در حال بارگیری…</p>
      ) : items.length === 0 ? (
        <p className="p-6 text-gray-500">هنوز چیزی اضافه نشده است. روی «افزودن» بزنید.</p>
      ) : (
        <ul className="divide-y">
          {items.map((item) => {
            const visible = sectionKey === "posts" ? item.isPublished : item.isActive;
            return (
              <li key={item.id} className="flex items-center gap-4 px-5 py-3">
                {hasImage && (
                  <div className="grid h-14 w-20 shrink-0 place-items-center overflow-hidden rounded bg-gray-100">
                    {item.image ? <img src={img(item.image)} alt="" className="h-full w-full object-cover" /> : <ImageOff size={18} className="text-gray-400" />}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className={`truncate font-semibold ${visible ? "" : "text-gray-400 line-through"}`}>{section.title(item) || "—"}</div>
                  <div className="text-sm text-gray-500">
                    {sectionKey === "prices" && (item.price != null ? `${Number(item.price)} ${item.currency}` : "قیمت را بپرسید")}
                    {sectionKey === "posts" && item.publishedAt && new Date(item.publishedAt).toLocaleDateString("fa-AF")}
                    {item.sortOrder != null && sectionKey !== "posts" && <span className="ms-3">ترتیب: {item.sortOrder}</span>}
                  </div>
                </div>
                <button onClick={() => toggle(item)} className="rounded p-2 text-gray-600 hover:bg-gray-100" title={visible ? "مخفی کردن" : "نمایش در سایت"} aria-label={visible ? "مخفی کردن" : "نمایش در سایت"}>
                  {visible ? <Eye size={18} /> : <EyeOff size={18} />}
                </button>
                <button onClick={() => setEditing(item)} className="rounded p-2 text-cyan-700 hover:bg-cyan-50" title="ویرایش" aria-label="ویرایش">
                  <Pencil size={18} />
                </button>
                <button onClick={() => remove(item)} className="rounded p-2 text-red-600 hover:bg-red-50" title="حذف" aria-label="حذف">
                  <Trash2 size={18} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {editing !== undefined && (
        <Editor
          key={editing?.id ?? "new"}
          sectionKey={sectionKey}
          section={section}
          item={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined);
            load();
          }}
        />
      )}
    </div>
  );
}

// ------------------------------------------------------------

export default function WebsiteManager() {
  const tabs = useMemo(() => [{ key: "settings", label: "اطلاعات عمومی" }, ...Object.entries(SECTIONS).map(([key, s]) => ({ key, label: s.label }))], []);
  const [tab, setTab] = useState("settings");

  return (
    <div className="p-6" dir="rtl">
      <ToastContainer position="top-center" rtl autoClose={2500} />
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">مدیریت وب‌سایت</h1>
          <p className="text-gray-600">هر تغییری که اینجا ذخیره کنید، فوراً در سایت عمومی دیده می‌شود.</p>
        </div>
        <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 rounded-md border border-cyan-700 px-4 py-2 font-semibold text-cyan-800 hover:bg-cyan-50">
          <ExternalLink size={18} /> دیدن سایت
        </a>
      </div>

      <div role="tablist" className="mb-5 flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={`rounded-full px-4 py-2 font-semibold transition-colors ${tab === t.key ? "bg-cyan-800 text-white" : "bg-white text-gray-700 hover:bg-gray-100"}`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "settings" ? <SettingsPanel /> : <ResourcePanel key={tab} sectionKey={tab} />}
    </div>
  );
}
