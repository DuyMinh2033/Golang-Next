/* eslint-disable react-hooks/exhaustive-deps */
"use client";
import { useQuery } from "@tanstack/react-query";
import { ReactNode, useEffect } from "react";
import Loading from "../components/Loading";
import toast from "react-hot-toast";
import { usePathname, useRouter } from "next/navigation";
import { useInitSocket } from "@/app/hook/useInitSocket";
import { useAuthStore } from "@/app/store/auth";
import { handleGetDetailUser } from "@/app/api/callApi";
const HIDDEN_HEADER_PATHS = ["/login", "/sign-up", "/"];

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
    queryFn: handleGetDetailUser,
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
    if (listMessageErr.includes(error?.message || "")) {
      toast.error("login required");
      route.push("/login");
    }
  }, [error?.message]);

  if (isLoading) return <Loading />;

  return <>{children}</>;
}
