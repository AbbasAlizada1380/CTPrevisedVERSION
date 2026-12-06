import fs from "fs";
import path from "path";
import { Op } from "sequelize";
import {
  SiteSetting,
  SiteSlide,
  SiteService,
  SitePrice,
  SiteGallery,
  SitePost,
  SITE_RESOURCES,
  toI18n,
} from "../../Models/site/index.js";

// ------------------------------------------------------------
// Settings
// ------------------------------------------------------------

/** Every setting the site understands: translatable text or a plain value. */
export const SETTING_FIELDS = {
  companyName: "i18n",
  tagline: "i18n",
  heroText: "i18n",
  aboutTitle: "i18n",
  about: "i18n",
  address: "i18n",
  hours: "i18n",
  phone: "plain",
  whatsapp: "plain",
  email: "plain",
  mapEmbedUrl: "plain",
  facebook: "plain",
  instagram: "plain",
  telegram: "plain",
};

const readSettings = async () => {
  const rows = await SiteSetting.findAll();
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return Object.fromEntries(
    Object.entries(SETTING_FIELDS).map(([key, kind]) => [
      key,
      kind === "i18n" ? toI18n(stored[key]) : stored[key] ?? "",
    ])
  );
};

export const getSettings = async (req, res) => {
  try {
    res.json(await readSettings());
  } catch (error) {
    console.error("getSettings:", error);
    res.status(500).json({ message: "Could not load website settings." });
  }
};

export const updateSettings = async (req, res) => {
  try {
    const body = req.body || {};
    for (const [key, kind] of Object.entries(SETTING_FIELDS)) {
      if (!(key in body)) continue;
      const value = kind === "i18n" ? toI18n(body[key]) : String(body[key] ?? "").trim();
      const [row] = await SiteSetting.findOrCreate({ where: { key }, defaults: { key, value } });
      row.value = value;
      await row.save();
    }
    res.json(await readSettings());
  } catch (error) {
    console.error("updateSettings:", error);
    res.status(500).json({ message: "Could not save website settings." });
  }
};

// ------------------------------------------------------------
// Public read endpoints (no login)
// ------------------------------------------------------------

const ORDER = [
  ["sortOrder", "ASC"],
  ["id", "ASC"],
];

const publishedPostsWhere = () => ({
  isPublished: true,
  [Op.or]: [{ publishedAt: null }, { publishedAt: { [Op.lte]: new Date() } }],
});

const postSummary = (p) => ({
  id: p.id,
  slug: p.slug,
  title: p.title,
  excerpt: p.excerpt,
  image: p.image,
  publishedAt: p.publishedAt || p.createdAt,
});

/** Everything the public pages need in one request. */
export const getPublicSite = async (req, res) => {
  try {
    const [settings, slides, services, prices, gallery, posts] = await Promise.all([
      readSettings(),
      SiteSlide.findAll({ where: { isActive: true }, order: ORDER }),
      SiteService.findAll({ where: { isActive: true }, order: ORDER }),
      SitePrice.findAll({ where: { isActive: true }, order: ORDER }),
      SiteGallery.findAll({ where: { isActive: true }, order: ORDER }),
      SitePost.findAll({
        where: publishedPostsWhere(),
        order: [["publishedAt", "DESC"], ["id", "DESC"]],
        limit: 3,
      }),
    ]);
    res.json({ settings, slides, services, prices, gallery, posts: posts.map(postSummary) });
  } catch (error) {
    console.error("getPublicSite:", error);
    res.status(500).json({ message: "Could not load the website." });
  }
};

export const getPublicPosts = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(24, Math.max(1, parseInt(req.query.limit, 10) || 9));
    const { rows, count } = await SitePost.findAndCountAll({
      where: publishedPostsWhere(),
      order: [["publishedAt", "DESC"], ["id", "DESC"]],
      limit,
      offset: (page - 1) * limit,
    });
    res.json({ posts: rows.map(postSummary), page, totalPages: Math.max(1, Math.ceil(count / limit)), total: count });
  } catch (error) {
    console.error("getPublicPosts:", error);
    res.status(500).json({ message: "Could not load posts." });
  }
};

export const getPublicPost = async (req, res) => {
  try {
    const post = await SitePost.findOne({ where: { slug: req.params.slug, ...publishedPostsWhere() } });
    if (!post) return res.status(404).json({ message: "Post not found." });
    res.json({ ...postSummary(post), body: post.body });
  } catch (error) {
    console.error("getPublicPost:", error);
    res.status(500).json({ message: "Could not load the post." });
  }
};

// ------------------------------------------------------------
// Admin CRUD for slides, services, prices, gallery and posts
// ------------------------------------------------------------

const resourceOf = (req, res) => {
  const resource = SITE_RESOURCES[req.params.resource];
  if (!resource) {
    res.status(404).json({ message: "Unknown website section." });
    return null;
  }
  return resource;
};

const removeUpload = (filename) => {
  if (!filename) return;
  const file = path.join(process.cwd(), "uploads", path.basename(filename));
  fs.promises.unlink(file).catch(() => {});
};

const slugify = (text) =>
  String(text || "")
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);

const toBool = (v) => v === true || v === "true" || v === "1" || v === 1 || v === "on";

/** Build model attributes from a JSON or multipart body. */
const pickFields = (resource, body) => {
  const data = {};
  for (const f of resource.i18n) if (f in body) data[f] = toI18n(body[f]);
  for (const f of resource.plain) {
    if (!(f in body)) continue;
    let v = body[f];
    if (f === "isActive" || f === "isPublished") v = toBool(v);
    else if (["sortOrder", "widthMm", "heightMm"].includes(f)) v = v === "" || v == null ? null : parseInt(v, 10);
    else if (f === "price") v = v === "" || v == null ? null : Number(v);
    else if (f === "publishedAt") v = v ? new Date(v) : null;
    else v = v == null ? null : String(v).trim();
    if (f === "sortOrder" && (v == null || Number.isNaN(v))) v = 0;
    data[f] = v;
  }
  return data;
};

const uniqueSlug = async (base, ignoreId = null) => {
  let slug = base || `post-${Date.now()}`;
  let n = 2;
  // eslint-disable-next-line no-await-in-loop
  while (await SitePost.findOne({ where: { slug, ...(ignoreId ? { id: { [Op.ne]: ignoreId } } : {}) } })) {
    slug = `${base}-${n++}`;
  }
  return slug;
};

export const listResource = async (req, res) => {
  const resource = resourceOf(req, res);
  if (!resource) return;
  try {
    const order = req.params.resource === "posts" ? [["publishedAt", "DESC"], ["id", "DESC"]] : ORDER;
    res.json(await resource.model.findAll({ order }));
  } catch (error) {
    console.error("listResource:", error);
    res.status(500).json({ message: "Could not load items." });
  }
};

export const createResource = async (req, res) => {
  const resource = resourceOf(req, res);
  if (!resource) return;
  try {
    const data = pickFields(resource, req.body || {});
    if (req.file) data.image = req.file.filename;
    if (req.params.resource === "posts") {
      data.slug = await uniqueSlug(slugify(data.slug || data.title?.en || data.title?.fa));
      if (!data.publishedAt) data.publishedAt = new Date();
    }
    const item = await resource.model.create(data);
    res.status(201).json(item);
  } catch (error) {
    if (req.file) removeUpload(req.file.filename);
    console.error("createResource:", error);
    res.status(500).json({ message: "Could not save the item." });
  }
};

export const updateResource = async (req, res) => {
  const resource = resourceOf(req, res);
  if (!resource) return;
  try {
    const item = await resource.model.findByPk(req.params.id);
    if (!item) {
      if (req.file) removeUpload(req.file.filename);
      return res.status(404).json({ message: "Item not found." });
    }
    const data = pickFields(resource, req.body || {});
    if (req.params.resource === "posts" && "slug" in data) {
      data.slug = await uniqueSlug(slugify(data.slug || item.title?.en || item.title?.fa), item.id);
    }
    const oldImage = item.image;
    if (req.file) data.image = req.file.filename;
    else if (toBool(req.body?.removeImage)) data.image = null;
    await item.update(data);
    if (oldImage && oldImage !== item.image) removeUpload(oldImage);
    res.json(item);
  } catch (error) {
    if (req.file) removeUpload(req.file.filename);
    console.error("updateResource:", error);
    res.status(500).json({ message: "Could not save the item." });
  }
};

export const deleteResource = async (req, res) => {
  const resource = resourceOf(req, res);
  if (!resource) return;
  try {
    const item = await resource.model.findByPk(req.params.id);
    if (!item) return res.status(404).json({ message: "Item not found." });
    const image = item.image;
    await item.destroy();
    removeUpload(image);
    res.json({ message: "Deleted." });
  } catch (error) {
    console.error("deleteResource:", error);
    res.status(500).json({ message: "Could not delete the item." });
  }
};
