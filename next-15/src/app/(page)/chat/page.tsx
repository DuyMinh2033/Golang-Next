"use client";

import NoChatSelected from "@/app/common/components/noChatSelected";
import SideBar from "@/app/common/components/sidebar";
import { useChat } from "@/app/store/useChat";
import React from "react";
import ChatContainer from "./ChatContainer";

const ChatPage = () => {
  const { selectedUser } = useChat();
  return (
    <div className="h-screen bg-base-200">
      <div className="flex items-center justify-center pt-20 px-4">
        <div className="bg-base-100 rounded-lg w-full max-w-6xl h-[calc(100vh-8rem)]">
          <div className="flex h-full rounded-lg overflow-hidden">
            <SideBar />
            {!selectedUser ? <NoChatSelected /> : <ChatContainer />}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ChatPage;
