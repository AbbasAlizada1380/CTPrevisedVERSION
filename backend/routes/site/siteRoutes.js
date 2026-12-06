import express from "express";
import fs from "fs";
import path from "path";
import multer from "multer";
import { isAdmin } from "../../middleware/authenticateJWT.js";
import {
  getPublicSite,
  getPublicPosts,
  getPublicPost,
  getSettings,
  updateSettings,
  listResource,
  createResource,
  updateResource,
  deleteResource,
} from "../../Controllers/site/siteController.js";

// ---------------- Image uploads for website content ----------------
const uploadsDir = path.join(process.cwd(), "uploads");
fs.mkdirSync(uploadsDir, { recursive: true });

const imageUpload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
      cb(null, `site-${Date.now()}-${Math.round(Math.random() * 1e6)}${ext}`);
    },
  }),
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ok = /\.(jpe?g|png|webp|gif)$/i.test(file.originalname) && /^image\//.test(file.mimetype);
    cb(ok ? null : new Error("Only JPG, PNG, WEBP or GIF images are allowed."), ok);
  },
});

const withImage = (req, res, next) =>
  imageUpload.single("image")(req, res, (err) => {
    if (err) return res.status(400).json({ message: err.message || "Image upload failed." });
    next();
  });

// ---------------- Public (no login): GET /public/... ----------------
export const publicSiteRouter = express.Router();
publicSiteRouter.get("/site", getPublicSite);
publicSiteRouter.get("/posts", getPublicPosts);
publicSiteRouter.get("/posts/:slug", getPublicPost);

// ---------------- Admin: /site/... (login + admin role) ----------------
export const adminSiteRouter = express.Router();
adminSiteRouter.use(isAdmin);
adminSiteRouter.get("/settings", getSettings);
adminSiteRouter.put("/settings", updateSettings);
adminSiteRouter.get("/:resource", listResource);
adminSiteRouter.post("/:resource", withImage, createResource);
adminSiteRouter.put("/:resource/:id", withImage, updateResource);
adminSiteRouter.delete("/:resource/:id", deleteResource);
