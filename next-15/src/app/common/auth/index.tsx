/* eslint-disable react-hooks/exhaustive-deps */
import { fetcher } from "@/app/api/useApi";
import { useAuthStore } from "@/app/store/auth";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import Loading from "../components/Loading";
import toast from "react-hot-toast";
import { redirect } from "next/navigation";

export default function AuthSync() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["get-user"],
    queryFn: async () => await fetcher("/auth/get-user"),
    retry: 0,
  });
  const { setIsLoggedIn } = useAuthStore();

  useEffect(() => {
    if (data) {
      setIsLoggedIn(true);
    }
  }, [data]);

  useEffect(() => {
    if (error) {
      toast.error("login required");
      redirect("/login");
    }
  }, [error]);

  if (isLoading) return <Loading />;
  return null;
}
