/* eslint-disable react-hooks/exhaustive-deps */
"use client";
import { fetcher } from "@/app/api/useApi";
import { useQuery } from "@tanstack/react-query";
import { ReactNode, useEffect } from "react";
import Loading from "../components/Loading";
import toast from "react-hot-toast";
import { usePathname, useRouter } from "next/navigation";
import { useInitSocket } from "@/app/hook/useInitSocket";
import { useAuthStore } from "@/app/store/auth";
const HIDDEN_HEADER_PATHS = ["/login", "/sign-up", "/"];
type CustomError = {
  data?: {
    error?: string;
  };
};
const listMessageErr = ["Invalid token", "Missing token"];

export default function AuthSyncProvider({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const IgnoreCheckAuth = HIDDEN_HEADER_PATHS.includes(pathname);
  const { userInfo, setUserInfo } = useAuthStore();

  const { data, isLoading, error, dataUpdatedAt } = useQuery({
    queryKey: ["get-user"],
    queryFn: async () => await fetcher("/auth/get-user"),
    retry: 0,
    enabled: !IgnoreCheckAuth,
  }); 

  const route = useRouter();
  const userId = data?.data?.userId;
  useEffect(() => {
    if (userId && !userInfo.userId) {
      setUserInfo({ userId });
    }
  }, [dataUpdatedAt]);

  useInitSocket(userId, dataUpdatedAt);

  useEffect(() => {
    const err = error as CustomError;
    if (listMessageErr.includes(err?.data?.error || "")) {
      toast.error("login required");
      route.push("/login");
    }
  }, [error]);

  if (isLoading) return <Loading />;

  return <>{children}</>;
}
