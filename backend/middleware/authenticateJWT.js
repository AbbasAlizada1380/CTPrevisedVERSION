import jwt from "jsonwebtoken";

// Same fallback the login controller has always used, so tokens keep
// verifying if JWT_SECRET is missing. Set JWT_SECRET in .env for real use.
const FALLBACK_SECRET = "your_jwt_secret_key";
let warnedAboutFallback = false;

/**
 * Read the secret lazily (at call time, not import time) so it always sees
 * the values loaded from .env, whatever order modules are imported in.
 */
export const getJwtSecret = () => {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  if (!warnedAboutFallback) {
    console.warn("⚠️  JWT_SECRET is not set in .env – using an insecure default secret.");
    warnedAboutFallback = true;
  }
  return FALLBACK_SECRET;
};

/** Pull a raw token out of an "Authorization: Bearer <token>" header or the "token" cookie. */
export const extractToken = (req) => {
  const authHeader = req.headers?.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  if (req.cookies && req.cookies.token) {
    return req.cookies.token;
  }
  return null;
};

/** Verify a token and return its payload ({ id, role, iat, exp }), or throw. */
export const verifyToken = (token) => jwt.verify(token, getJwtSecret());

/**
 * Middleware: authenticate the user via JWT.
 * Attaches `req.user` with the decoded token payload.
 */
export const authenticate = (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    return res.status(401).json({ message: "Authentication required. No token provided." });
  }

  try {
    req.user = verifyToken(token);
    next();
  } catch (error) {
    return res.status(401).json({ message: "Invalid or expired token." });
  }
};

/**
 * Middleware: only let admins through. Must be used AFTER `authenticate`.
 */
export const isAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: "Authentication required." });
  }

  const isAdminUser =
    req.user.isAdmin === true ||
    req.user.role === "admin" ||
    req.user.role === "superadmin";

  if (!isAdminUser) {
    return res.status(403).json({ message: "Forbidden: Admin access required." });
  }

  next();
};
