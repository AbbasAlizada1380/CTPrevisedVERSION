import axios from "axios";
import { useQuery, keepPreviousData } from "@tanstack/react-query";

const BASE_URL = import.meta.env.VITE_BASE_URL;

/** Full URL of an uploaded image (or null). */
export const imageUrl = (file) => (file ? `${BASE_URL}/uploads/${encodeURIComponent(file)}` : null);

/** Settings, slides, services, prices, gallery and the latest posts. */
export const useSite = () =>
  useQuery({
    queryKey: ["public-site"],
    queryFn: () => axios.get(`${BASE_URL}/public/site`).then((r) => r.data),
    staleTime: 60_000,
  });

export const usePosts = (page) =>
  useQuery({
    queryKey: ["public-posts", page],
    queryFn: () => axios.get(`${BASE_URL}/public/posts`, { params: { page } }).then((r) => r.data),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

export const usePost = (slug) =>
  useQuery({
    queryKey: ["public-post", slug],
    queryFn: () => axios.get(`${BASE_URL}/public/posts/${encodeURIComponent(slug)}`).then((r) => r.data),
    retry: (count, err) => err?.response?.status !== 404 && count < 2,
    staleTime: 60_000,
  });

/** Turn a phone number into a wa.me link. */
export const whatsappLink = (number) => {
  const digits = String(number || "").replace(/[^\d]/g, "");
  return digits ? `https://wa.me/${digits}` : null;
};

export const telLink = (number) => {
  const clean = String(number || "").replace(/[^\d+]/g, "");
  return clean ? `tel:${clean}` : null;
};
