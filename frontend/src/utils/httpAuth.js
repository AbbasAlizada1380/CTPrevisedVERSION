import axios from "axios";
import { selectAuthToken } from "./authToken";
import { getSocketId } from "../realtime/socketState";
import { signOutSuccess } from "../state/userSlice/userSlice";

const BASE_URL = import.meta.env.VITE_BASE_URL || "";

const isApiUrl = (url) =>
  typeof url === "string" && !!BASE_URL && url.startsWith(BASE_URL);

const isLoginUrl = (url) => typeof url === "string" && /\/users\/login\/?$/.test(url.split("?")[0]);

let store = null;

/** Headers every request to our API should carry. */
export const getAuthHeaders = () => {
  const headers = {};
  const token = store ? selectAuthToken(store.getState()) : null;
  if (token) headers.Authorization = `Bearer ${token}`;
  const socketId = getSocketId();
  if (socketId) headers["X-Socket-Id"] = socketId;
  return headers;
};

let signingOut = false;
const handleUnauthorized = (url) => {
  if (!store || isLoginUrl(url) || signingOut) return;
  if (!store.getState()?.user?.currentUser) return;
  signingOut = true;
  store.dispatch(signOutSuccess());
  if (window.location.pathname !== "/sign-in") window.location.assign("/sign-in");
  setTimeout(() => (signingOut = false), 2000);
};

/**
 * Attach the JWT to every request that goes to our backend, from the shared
 * axios instance and from fetch(), and sign out if the server says the
 * session is no longer valid.
 */
export const setupHttpAuth = (reduxStore) => {
  store = reduxStore;

  // --- axios -------------------------------------------------------------
  axios.interceptors.request.use((config) => {
    const url = config.baseURL ? `${config.baseURL}${config.url || ""}` : config.url;
    if (isApiUrl(url)) {
      const extra = getAuthHeaders();
      for (const [key, value] of Object.entries(extra)) {
        if (!config.headers?.has?.(key) && !config.headers?.[key]) {
          config.headers.set ? config.headers.set(key, value) : (config.headers[key] = value);
        }
      }
    }
    return config;
  });

  axios.interceptors.response.use(
    (response) => response,
    (error) => {
      const url = error.config
        ? `${error.config.baseURL || ""}${error.config.url || ""}`
        : "";
      if (error.response?.status === 401 && isApiUrl(url)) handleUnauthorized(url);
      return Promise.reject(error);
    }
  );

  // --- fetch (used by a few pages and the AI query box) -------------------
  if (typeof window !== "undefined" && window.fetch && !window.fetch.__ctpAuth) {
    const originalFetch = window.fetch.bind(window);
    const authFetch = async (input, init = {}) => {
      const url = typeof input === "string" ? input : input?.url;
      if (!isApiUrl(url)) return originalFetch(input, init);

      const headers = new Headers(init.headers || (input instanceof Request ? input.headers : undefined));
      for (const [key, value] of Object.entries(getAuthHeaders())) {
        if (!headers.has(key)) headers.set(key, value);
      }
      const response = await originalFetch(input, { ...init, headers });
      if (response.status === 401) handleUnauthorized(url);
      return response;
    };
    authFetch.__ctpAuth = true;
    window.fetch = authFetch;
  }
};
