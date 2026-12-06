// ============================================================
// Public website content (managed from the dashboard)
// Text that appears on the site is stored per language as JSON:
//   { "fa": "...", "ps": "...", "en": "..." }
// ============================================================
import { DataTypes } from "sequelize";
import sequelize from "../../dbconnection.js";

export const LANGS = ["fa", "ps", "en"];

/** Normalise any input into { fa, ps, en } strings. */
export const toI18n = (value) => {
  let v = value;
  if (typeof v === "string") {
    try {
      v = JSON.parse(v);
    } catch {
      v = { fa: v };
    }
  }
  if (!v || typeof v !== "object") v = {};
  return Object.fromEntries(LANGS.map((l) => [l, typeof v[l] === "string" ? v[l] : ""]));
};

/** A TEXT column that reads/writes a { fa, ps, en } object. */
const i18n = (name, { allowNull = true } = {}) => ({
  type: DataTypes.TEXT("long"),
  allowNull,
  get() {
    const raw = this.getDataValue(name);
    if (!raw) return toI18n({});
    try {
      return toI18n(JSON.parse(raw));
    } catch {
      return toI18n({ fa: raw });
    }
  },
  set(value) {
    this.setDataValue(name, JSON.stringify(toI18n(value)));
  },
});

const common = {
  sortOrder: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
  isActive: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
};

/** Key/value settings: company name, tagline, about text, phone, address… */
export const SiteSetting = sequelize.define(
  "SiteSetting",
  {
    key: { type: DataTypes.STRING(100), allowNull: false, unique: true },
    value: {
      type: DataTypes.TEXT("long"),
      allowNull: true,
      get() {
        const raw = this.getDataValue("value");
        if (raw == null) return null;
        try {
          return JSON.parse(raw);
        } catch {
          return raw;
        }
      },
      set(v) {
        this.setDataValue("value", JSON.stringify(v ?? null));
      },
    },
  },
  { tableName: "site_settings" }
);

export const SiteSlide = sequelize.define(
  "SiteSlide",
  {
    title: i18n("title"),
    subtitle: i18n("subtitle"),
    image: { type: DataTypes.STRING, allowNull: true },
    ...common,
  },
  { tableName: "site_slides" }
);

export const SiteService = sequelize.define(
  "SiteService",
  {
    title: i18n("title"),
    description: i18n("description"),
    icon: { type: DataTypes.STRING(50), allowNull: true, defaultValue: "plate" },
    image: { type: DataTypes.STRING, allowNull: true },
    ...common,
  },
  { tableName: "site_services" }
);

export const SitePrice = sequelize.define(
  "SitePrice",
  {
    name: i18n("name"),
    widthMm: { type: DataTypes.INTEGER, allowNull: true },
    heightMm: { type: DataTypes.INTEGER, allowNull: true },
    price: { type: DataTypes.DECIMAL(12, 2), allowNull: true },
    currency: { type: DataTypes.STRING(10), allowNull: false, defaultValue: "AFN" },
    unit: i18n("unit"),
    note: i18n("note"),
    ...common,
  },
  { tableName: "site_prices" }
);

export const SiteGallery = sequelize.define(
  "SiteGallery",
  {
    title: i18n("title"),
    image: { type: DataTypes.STRING, allowNull: true },
    ...common,
  },
  { tableName: "site_gallery" }
);

export const SitePost = sequelize.define(
  "SitePost",
  {
    slug: { type: DataTypes.STRING(160), allowNull: false, unique: true },
    title: i18n("title"),
    excerpt: i18n("excerpt"),
    body: i18n("body"),
    image: { type: DataTypes.STRING, allowNull: true },
    isPublished: { type: DataTypes.BOOLEAN, allowNull: false, defaultValue: true },
    publishedAt: { type: DataTypes.DATE, allowNull: true },
  },
  { tableName: "site_posts" }
);

/** Resources the dashboard can manage, with their translatable fields. */
export const SITE_RESOURCES = {
  slides: { model: SiteSlide, i18n: ["title", "subtitle"], plain: ["sortOrder", "isActive"] },
  services: { model: SiteService, i18n: ["title", "description"], plain: ["icon", "sortOrder", "isActive"] },
  prices: {
    model: SitePrice,
    i18n: ["name", "unit", "note"],
    plain: ["widthMm", "heightMm", "price", "currency", "sortOrder", "isActive"],
  },
  gallery: { model: SiteGallery, i18n: ["title"], plain: ["sortOrder", "isActive"] },
  posts: { model: SitePost, i18n: ["title", "excerpt", "body"], plain: ["slug", "isPublished", "publishedAt"] },
};
