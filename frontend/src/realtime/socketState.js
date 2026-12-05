// Shared, framework-free state for the real-time connection.

let currentSocketId = null;
const listeners = new Set();

/** Id of this tab's socket; sent as X-Socket-Id so the server skips echoing our own changes. */
export const getSocketId = () => currentSocketId;
export const setSocketId = (id) => {
  currentSocketId = id || null;
};

/** Subscribe to "data:changed" events. Returns an unsubscribe function. */
export const onDataChanged = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export const notifyDataChanged = (event) => {
  listeners.forEach((listener) => {
    try {
      listener(event);
    } catch (err) {
      console.error("Live update listener failed:", err);
    }
  });
};
