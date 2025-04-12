/* eslint-disable react-hooks/exhaustive-deps */
import { fetcher } from "@/app/api/useApi";
import { useAuthStore } from "@/app/store/auth";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import Loading from "../components/Loading";

export default function AuthSync() {
  const router = useRouter();
  const { data, isLoading } = useQuery({
    queryKey: ["get-user"],
    queryFn: async () => await fetcher("/auth/get-user"),
  });
  const { isLoggedIn, setIsLoggedIn } = useAuthStore();
  console.log("🚀 ~ AuthSync ~ isLoggedIn:", isLoggedIn);

  useEffect(() => {
    if (isLoading) return;

    if (!data) {
      router.push("/login");
    } else if (!isLoggedIn) {
      setIsLoggedIn(true);
    }
  }, [data, isLoading]);

  if (isLoading) return <Loading />;
  return null;
}
