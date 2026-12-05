import { useEffect, useRef } from "react";
import { onDataChanged } from "./socketState";

/**
 * Re-run `refresh` when another user changes one of `entities`.
 *
 * Entity names match the backend's route prefixes, e.g.
 * "orderItems", "customers", "companystock", "stock/income", "receipts".
 * A database import ("database") or a reconnect ("*") refreshes every page.
 *
 * Bursts of events are collapsed into one refresh (default 400 ms).
 *
 *   useLiveRefresh(["customers"], () => fetchCustomers(currentPage));
 */
export default function useLiveRefresh(entities, refresh, { delay = 400 } = {}) {
  const refreshRef = useRef(refresh);
  refreshRef.current = refresh;

  const key = Array.isArray(entities) ? entities.join("|") : String(entities);

  useEffect(() => {
    const wanted = new Set(key.split("|"));
    let timer = null;

    const unsubscribe = onDataChanged((event) => {
      const entity = event?.entity;
      if (entity !== "*" && entity !== "database" && !wanted.has(entity)) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        try {
          const result = refreshRef.current?.();
          if (result && typeof result.catch === "function") result.catch(() => {});
        } catch (err) {
          console.error("Live refresh failed:", err);
        }
      }, delay);
    });

    return () => {
      clearTimeout(timer);
      unsubscribe();
    };
  }, [key, delay]);
}
