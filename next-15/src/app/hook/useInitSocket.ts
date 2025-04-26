/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/exhaustive-deps */
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useChat } from "../store/useChat";

let socket: WebSocket | null = null;

const initSocket = (userId: string, onMessage?: (msg: any) => void) => {
  socket = new WebSocket(`ws://localhost:9000/api/ws/?userId=${userId}`);
  socket.onopen = () => {
    console.log("[WebSocket] Connected");
  };
  socket.onmessage = (event) => {
    const data = JSON.parse(event.data);
    onMessage?.(data);
  };
};

export const closeSocket = () => {
  if (socket) {
    socket.close();
  }
};

export function useInitSocket(userId?: string, dataUpdatedAt?: number) {
  const queryClient = useQueryClient();
  const { setMessages } = useChat();

  useEffect(() => {
    if (!userId) return;
    initSocket(userId, (msg) => {
      const type = msg?.type;
      if (["USER_ONLINE", "USER_OFFLINE"].includes(type)) {
        queryClient.invalidateQueries({ queryKey: ["get-user-online"] });
      } else if (type === "NEW_MESSAGE") {
        if (msg?.message?.data) {
          setMessages((prev) => [...prev, msg.message.data]);
        }
      }
    });
    return () => closeSocket();
  }, [dataUpdatedAt]);
}
