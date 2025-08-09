import { viewVideoCall } from "@/app/hook/useInitSocket";
import { useChat } from "@/app/store/useChat";
import { Video, X } from "lucide-react";

import Image from "next/image";

const ChatHeader = () => {
  const { selectedUser, setSelectedUser } = useChat();
  const onlineUsers = ["67fb26aa93bd5440190aaaf4"];

  const handleOpenVideoCall = () => {
    viewVideoCall(selectedUser);
  };

  return (
    <div className="p-2.5 border-b border-base-300">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {/* Avatar */}
          <div className="avatar">
            <div className="size-10 rounded-full relative">
              <Image
                src={
                  "https://static01.nyt.com/images/2022/09/16/arts/16CAMERON1/16CAMERON1-mediumSquareAt3X.jpg"
                }
                alt={"avatar"}
                height={500}
                width={500}
              />
            </div>
          </div>
          {/* User info */}
          <div>
            <h3 className="font-medium">{selectedUser}</h3>
            <p className="text-sm text-base-content/70">
              {onlineUsers.includes(selectedUser) ? "Online" : "Offline"}
            </p>
          </div>
        </div>

        {/* Close button */}
        <div className="flex items-center justify-center gap-5">
          <button onClick={handleOpenVideoCall}>
            <Video />
          </button>
          <button onClick={() => setSelectedUser("")}>
            <X />
          </button>
        </div>
      </div>
    </div>
  );
};
export default ChatHeader;
