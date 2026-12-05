import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useQueryClient } from "@tanstack/react-query";
import { io } from "socket.io-client";
import { selectAuthToken } from "../utils/authToken";
import { notifyDataChanged, setSocketId } from "./socketState";

const BASE_URL = import.meta.env.VITE_BASE_URL;

/**
 * Keeps one Socket.IO connection open while a user is signed in and
 * fans "data:changed" events out to the pages that care.
 */
export default function SocketProvider({ children }) {
  const token = useSelector(selectAuthToken);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!token || !BASE_URL) return undefined;

    const socket = io(BASE_URL, {
      auth: { token },
      reconnectionDelayMax: 10000,
    });

    socket.on("connect", () => setSocketId(socket.id));
    socket.on("disconnect", () => setSocketId(null));

    // After a reconnect we may have missed events: refresh whatever is on screen.
    socket.io.on("reconnect", () => {
      notifyDataChanged({ entity: "*", reason: "reconnect" });
      queryClient.invalidateQueries();
    });

    socket.on("connect_error", (err) => {
      if (err?.message === "unauthorized") socket.disconnect();
    });

    socket.on("data:changed", (event) => {
      notifyDataChanged(event);
      // Pages built on React Query (loans, employees, wallets, reports):
      // invalidating only refetches the queries that are currently mounted.
      queryClient.invalidateQueries();
    });

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      setSocketId(null);
    };
  }, [token, queryClient]);

  return children;
}
