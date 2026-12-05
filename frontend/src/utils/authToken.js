import CryptoJS from "crypto-js";

const ENCRYPT_SECRET = import.meta.env.VITE_TOKEN_SECRET || "default-secret";

const looksLikeJwt = (value) =>
  typeof value === "string" && value.split(".").length === 3;

/**
 * Turn whatever is stored in Redux into a raw JWT.
 * Older sessions saved the token AES-encrypted; decrypt those so people
 * who are already signed in don't get kicked out by this update.
 */
export const toRawToken = (stored) => {
  if (!stored) return null;
  if (looksLikeJwt(stored)) return stored;
  try {
    const decrypted = CryptoJS.AES.decrypt(stored, ENCRYPT_SECRET).toString(CryptoJS.enc.Utf8);
    return looksLikeJwt(decrypted) ? decrypted : null;
  } catch {
    return null;
  }
};

/** Raw JWT for the signed-in user, read from a Redux state object. */
export const selectAuthToken = (state) => toRawToken(state?.user?.accessToken);
