// ============================================================
// Real-time updates over Socket.IO
// ------------------------------------------------------------
// The server never pushes records. After a successful write it
// broadcasts a small "data:changed" signal ({ entity, ... }) and
// each open page refetches what it shows through the normal,
// authenticated REST endpoints.
// ============================================================
import { Server } from "socket.io";
import { verifyToken } from "./middleware/authenticateJWT.js";

let io = null;

/**
 * Attach Socket.IO to the HTTP server.
 * Every connection must present a valid JWT in `auth.token`.
 */
export const initSocket = (httpServer, { origins }) => {
  io = new Server(httpServer, {
    cors: {
      origin: origins,
      credentials: true,
    },
  });

  // Handshake authentication
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error("unauthorized"));
    try {
      socket.user = verifyToken(token);
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const { id, role } = socket.user;
    socket.join(`user:${id}`);
    if (role) socket.join(`role:${role}`);

    // Disconnect when the token expires, so a stale tab can't keep listening.
    const msLeft = socket.user.exp ? socket.user.exp * 1000 - Date.now() : null;
    let expiryTimer = null;
    if (msLeft && msLeft > 0) {
      expiryTimer = setTimeout(() => socket.disconnect(true), Math.min(msLeft, 2 ** 31 - 1));
    }
    socket.on("disconnect", () => expiryTimer && clearTimeout(expiryTimer));
  });

  return io;
};

/**
 * Tell every connected client that `entity` changed.
 * `exceptSocketId` skips the tab that made the change (it refreshes itself already).
 */
export const emitChange = (entity, details = {}, exceptSocketId = null) => {
  if (!io) return;
  const payload = { entity, ...details, at: Date.now() };
  const target = exceptSocketId ? io.except(exceptSocketId) : io;
  target.emit("data:changed", payload);
};

// Writes to these paths don't change business data, so they never broadcast.
const SILENT_PATHS = [
  /^\/users\/login\/?$/,
  /^\/users\/forgot-password\/?$/,
  /^\/users\/reset-password\//,
  /^\/query\/?$/,
];

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/** "/stock/income/12?x=1" -> "stock/income", "/orderItems/approve" -> "orderItems" */
export const entityFromPath = (path) => {
  const parts = path.split("?")[0].split("/").filter(Boolean);
  if (parts.length === 0) return null;
  if (parts[0] === "stock" && parts[1]) return `stock/${parts[1]}`;
  return parts[0];
};

/**
 * Express middleware: after any successful write request, broadcast a change
 * for the resource it touched. It runs on the response's "finish" event, which
 * fires after the controller has committed its transaction and replied.
 */
export const liveUpdates = (req, res, next) => {
  if (!WRITE_METHODS.has(req.method)) return next();

  const path = req.originalUrl.split("?")[0];
  if (SILENT_PATHS.some((re) => re.test(path))) return next();

  res.on("finish", () => {
    if (res.statusCode < 200 || res.statusCode >= 300) return;
    const entity = entityFromPath(path);
    if (!entity) return;
    emitChange(
      entity,
      { method: req.method, path, by: req.user?.id ?? null },
      req.get("X-Socket-Id") || null
    );
  });

  next();
};
