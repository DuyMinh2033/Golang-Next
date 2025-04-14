/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";
import { fetcher } from "@/app/api/useApi";
  import { useAuthStore } from "@/app/store/auth";
import { useMutation } from "@tanstack/react-query";
import { LogOut, MessageSquare, Settings, User } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Loading from "../Loading";
import { closeSocket } from "@/app/(page)/chat/socket";

const Header = () => {
  const { isLoggedIn, setIsLoggedIn } = useAuthStore();
  const typeButton = isLoggedIn ? "Logout" : "Login";
  const router = useRouter();
  const { mutate: mutateLogout, isPending } = useMutation({
    mutationFn: async (values: any) => {
      return fetcher("/auth/logout", { body: values });
    },
  });
  const handleOnClick = () => {
    if (typeButton === "Login") {
      router.push("/login");
    } else {
      mutateLogout(
        {},
        {
          onSuccess: (data) => {
            if (data) {
              setIsLoggedIn(false);
              toast.success("logout successful");
              router.push("/login");
              closeSocket();
            }
          },
          onError: () => {
            toast.error("Login fail");
          },
        }
      );
    }
  };
  if (isPending) {
    return <Loading />;
  }
  return (
    <div
      className="border-b border-base-300 fixed w-full top-0 z-40 
    backdrop-blur-lg bg-base-100/80"
    >
      <div className="container mx-auto px-12 h-16">
        <div className="flex items-center justify-between h-full">
          <div className="flex items-center gap-8">
            <Link
              href="/"
              className="flex items-center gap-2.5 hover:opacity-80 transition-all"
            >
              <div className="size-9 rounded-lg bg-primary/10 flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-primary" />
              </div>
              <h1 className="text-lg font-bold">Chatty</h1>
            </Link>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={"/settings"}
              className={`
              btn btn-sm gap-2 transition-colors
              
              `}
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Settings</span>
            </Link>

            {isLoggedIn && (
              <>
                <Link href={"/profile"} className={`btn btn-sm gap-2`}>
                  <User className="size-5" />
                  <span className="hidden sm:inline">Profile</span>
                </Link>
              </>
            )}
            <button className="flex gap-2 items-center" onClick={() => {}}>
              <LogOut className="size-5" />
              <span
                className="hidden sm:inline"
                onClick={() => handleOnClick()}
              >
                {typeButton}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
export default Header;
