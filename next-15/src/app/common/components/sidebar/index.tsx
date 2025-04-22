"use client";
import { fetcher } from "@/app/api/useApi";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import Image from "next/image";
import SidebarSkeleton from "../skeletor/SidebarSkeleton";
import { useChat } from "@/app/store/useChat";
import { useAuthStore } from "@/app/store/auth";
import Modal from "../Modal";
import { useState } from "react";
import toast from "react-hot-toast";
type UserInfo = {
  id: string;
  name: string;
  email: string;
  image: string;
};
const SideBar = () => {
  const { selectedUser, setSelectedUser } = useChat();
  const { userInfo } = useAuthStore();
  const [isOpenModal, setIsOpenModal] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ["get-contacts"],
    queryFn: async () => {
      return await fetcher("/auth/get-contacts");
    },
    enabled: !!userInfo.userId,
  });

  const { data: dataOnline, isLoading: isLoadingUserOnline } = useQuery({
    queryKey: ["get-user-online"],
    queryFn: async () => {
      return await fetcher("/ws/online-users");
    },
    enabled: !!userInfo.userId,
  });

  const { data: listFriends, isLoading: isLoadingFriend } = useQuery({
    queryKey: ["list-friends"],
    queryFn: async () => {
      return await fetcher("/friend/get-list");
    },
    staleTime: 5 * 1000 * 60,
    enabled: isOpenModal,
  });

  const { mutate: mutateAddContact, isPending } = useMutation({
    mutationFn: async (value: { email: string }) =>
      fetcher("/friend/add-friend", { body: value }),
  });

  const { mutate: mutateAccept, isPending: isPendingAccept } = useMutation({
    mutationFn: async (value: { friendId: string }) =>
      fetcher("/friend/confirm", { body: value }),
  });

  if (isLoading || isLoadingUserOnline) {
    return <SidebarSkeleton />;
  }

  const onlineUsers = dataOnline?.users || [];
  const handleAddContact = (value: { email: string }) => {
    mutateAddContact(
      { email: value.email },
      {
        onSuccess: (data) => toast.success(`${data?.message}`),
        onError: (err) => {
          const customError = err as { data?: { message?: string | string[] } };
          toast.error(`${customError?.data?.message || ""}`);
        },
      }
    );
  };

  const handleAcceptFriend = (friendId: string) => {
    mutateAccept(
      { friendId },
      {
        onSuccess: (data) => {
          toast.success(data?.message);
        },
        onError: (err) => {
          const customError = err as { data?: { message?: string | string[] } };
          toast.error(`${customError?.data?.message || ""}`);
        },
      }
    );
  };

  return (
    <>
      <aside className="h-full w-20 lg:w-72 border-r border-base-300 flex flex-col transition-all duration-200">
        <div className="border-b border-base-300 w-full p-5">
          <div
            className="flex items-center justify-center"
            onClick={() => setIsOpenModal(true)}
          >
            <Users className="size-6" />
            <span className="font-medium hidden lg:block">Contacts</span>
          </div>
          {/* TODO: Online filter toggle */}
          <div className="mt-3 hidden lg:flex items-center gap-2">
            <label className="cursor-pointer flex items-center gap-2">
              <input
                type="checkbox"
                //   checked={showOnlineOnly}
                //   onChange={(e) => setShowOnlineOnly(e.target.checked)}
                className="checkbox checkbox-sm"
              />
              <span className="text-sm">Show online only</span>
            </label>
            <span className="text-xs text-zinc-500">(online)</span>
          </div>
        </div>
        <div className="overflow-y-auto w-full py-3">
          {data?.data?.map((userInfo: UserInfo) => (
            <button
              key={userInfo?.id}
              onClick={() => setSelectedUser(userInfo?.id)}
              className={`
                w-full p-3 flex items-center gap-3
                transition-colors duration-300 ease-in-out
                ${
                  selectedUser === userInfo?.id
                    ? "bg-base-300 ring-1 ring-base-300"
                    : ""
                }
              `}
            >
              <div className="relative mx-auto lg:mx-0">
                <Image
                  src={
                    "https://static01.nyt.com/images/2022/09/16/arts/16CAMERON1/16CAMERON1-mediumSquareAt3X.jpg"
                  }
                  height={500}
                  width={500}
                  alt={"avatar"}
                  className="size-12 object-cover rounded-full"
                />
                {onlineUsers.includes(userInfo?.id) && (
                  <span
                    className="absolute bottom-0 right-0 size-3 bg-green-500 
                    rounded-full ring-2 ring-zinc-900"
                  />
                )}
              </div>

              {/* User info - only visible on larger screens */}
              <div className="hidden lg:block text-left min-w-0">
                <div className="font-medium truncate">{userInfo.name}</div>
                <div className="text-sm text-zinc-400">
                  {onlineUsers.includes(userInfo?.id) ? "Online" : "Offline"}
                </div>
              </div>
            </button>
          ))}

          {/* {filteredUsers && filteredUsers.length === 0 && (
            <div className="text-center text-zinc-500 py-4">
              No online users
            </div>
          )} */}
        </div>
      </aside>
      <Modal
        isOpen={isOpenModal}
        onClose={() => setIsOpenModal(false)}
        onSubmit={handleAddContact}
        isLoading={isPending || isLoadingFriend || isPendingAccept}
        list={listFriends?.data}
        onAccept={handleAcceptFriend}
      />
    </>
  );
};

export default SideBar;
