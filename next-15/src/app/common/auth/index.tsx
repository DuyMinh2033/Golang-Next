/* eslint-disable react-hooks/exhaustive-deps */
"use client";
import { fetcher } from "@/app/api/useApi";
import { useAuthStore } from "@/app/store/auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import Loading from "../components/Loading";
import toast from "react-hot-toast";
import { useRouter } from "next/navigation";
import { initSocket } from "@/app/(page)/chat/socket";

export default function AuthSync() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["get-user"],
    queryFn: async () => await fetcher("/auth/get-user"),
    retry: 0,
  });
  const { setIsLoggedIn, setUserInfo } = useAuthStore();
  const route = useRouter();
  const queryClient = useQueryClient();
  useEffect(() => {
    const userId = data?.data?.userId;
    if (userId && !data) {
      initSocket(userId, (msg) => {
        console.log("🚀 ~ initSocket ~ msg:", msg);
        if (msg.event === "user_online") {
          queryClient.invalidateQueries({
            queryKey: ["get-user-online"],
          });
        }
        if (msg?.type === "NEW_MESSAGE") {
          queryClient.invalidateQueries({
            queryKey: ["get-chat-details"],
          });
        }
      });
      setUserInfo({ userId });
      setIsLoggedIn(true);
    }
  }, [data]);

  useEffect(() => {
    if (error) {
      console.log("run", error);
      toast.error("login required");
      route.push("/login");
    }
  }, [error]);

  if (isLoading) return <Loading />;
  return null;
}
