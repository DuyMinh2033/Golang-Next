/* eslint-disable react-hooks/exhaustive-deps */
"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ReactNode, useEffect } from "react";
import Loading from "../components/Loading";
import toast from "react-hot-toast";
import { usePathname, useRouter } from "next/navigation";
import { useInitSocket } from "@/app/hook/useInitSocket";
import { useAuthStore } from "@/app/store/auth";
import { handleGetDetailUser } from "@/app/api/callApi";
import { fetcher } from "@/app/api/useApi";
const HIDDEN_HEADER_PATHS = ["/login", "/sign-up", "/"];

const listMessageErr = {
  invalidToken: "Invalid token",
  missingToken: "Missing token",
};
export default function AuthSyncProvider({
  children,
}: {
  children: ReactNode;
}) {
  const queryClient = useQueryClient();
  const pathname = usePathname();
  const IgnoreCheckAuth = HIDDEN_HEADER_PATHS.includes(pathname);
  const { userInfo, setUserInfo } = useAuthStore();

  const { data, isLoading, error, dataUpdatedAt } = useQuery({
    queryKey: ["get-user"],
    queryFn: handleGetDetailUser,
    retry: 0,
    enabled: !IgnoreCheckAuth,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: async () => await fetcher("/auth/refetch-token"),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["get-user"] }),
  });

  const route = useRouter();
  const userId = data?.data?.userId;
  useEffect(() => {
    if (userId && !userInfo.userId) {
      setUserInfo(data?.data);
    }
  }, [dataUpdatedAt]);

  useInitSocket(userId, dataUpdatedAt);

  useEffect(() => {
    switch (error?.message) {
      case listMessageErr.missingToken:
        toast.error("login required");
        route.push("/login");
        break;
      case listMessageErr.invalidToken:
        mutate();
        break;
      default:
        if (error?.message) {
          toast.error(error?.message);
        }
        break;
    }
  }, [error?.message]);

  if (isLoading || isPending) return <Loading />;

  return <>{children}</>;
}
