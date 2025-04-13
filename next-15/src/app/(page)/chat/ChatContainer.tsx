/* eslint-disable react-hooks/exhaustive-deps */
import { fetcher } from "@/app/api/useApi";
import ChatHeader from "@/app/common/components/chatheader";
import MessageInput, { FormValues } from "@/app/common/components/messageInput";
import MessageSkeleton from "@/app/common/components/skeletor/MessageSkeleton ";
import { useChat } from "@/app/store/useChat";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Image from "next/image";
import { useEffect, useRef } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { closeSocket, initSocket } from "./socket";
import { useAuthStore } from "@/app/store/auth";

const formatMessageTime = (date: string) => {
  return new Date(date).toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
};

type RequestType = FormValues & {
  receiverId?: string;
};

type Response = {
  _id: string;
  text: string;
  image: string;
  createdAt: string;
  receiverId: string;
};

const ChatContainer = () => {
  const methods = useForm<FormValues>({
    mode: "onChange",
    defaultValues: { text: "", image: null },
  });

  const { selectedUser } = useChat();
  const { userInfo } = useAuthStore();
  const queryClient = useQueryClient();
  const messageEndRef = useRef<HTMLDivElement | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["get-chat-details", selectedUser],
    queryFn: async () =>
      await fetcher("/message/get-details", {
        method: "POST",
        body: { receiverId: selectedUser },
      }),
    enabled: !!selectedUser,
  });

  const { mutate } = useMutation({
    mutationFn: async (values: RequestType) => {
      return await fetcher("/message/send-message", { body: values });
    },
  });

  const handleSendMessage = ({ text, image }: FormValues) => {
    if (!selectedUser) return;
    mutate(
      {
        receiverId: selectedUser,
        text,
        image,
      },
      {
        onSuccess: () => {
          methods.setValue("text", "");
          queryClient.invalidateQueries({
            queryKey: ["get-chat-details", selectedUser],
          });
        },
      }
    );
  };

  useEffect(() => {
    if (messageEndRef.current && data?.conversations) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [data?.conversations]);

  useEffect(() => {
    initSocket(userInfo.userId, (msg) => {
      if (msg?.type === "NEW_MESSAGE") {
        console.log("new message", userInfo.userId);
        queryClient.invalidateQueries({
          queryKey: ["get-chat-details", selectedUser],
        });
      }
    });
    return () => {
      closeSocket();
    };
  }, []);

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <ChatHeader />
      {isLoading ? (
        <MessageSkeleton />
      ) : (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {data?.conversations?.map((message: Response) => (
            <div
              key={message._id}
              className={`chat ${
                message.receiverId !== selectedUser ? "chat-start" : "chat-end"
              }`}
              ref={messageEndRef}
            >
              <div className=" chat-image avatar">
                <div className="size-10 rounded-full border">
                  <Image
                    src={
                      "https://static01.nyt.com/images/2022/09/16/arts/16CAMERON1/16CAMERON1-mediumSquareAt3X.jpg"
                    }
                    width={500}
                    height={500}
                    alt="profile pic"
                  />
                </div>
              </div>
              <div className="chat-header mb-1">
                <time className="text-xs opacity-50 ml-1">
                  {formatMessageTime(message.createdAt)}
                </time>
              </div>
              <div className="chat-bubble flex flex-col">
                {message?.image && (
                  <Image
                    src={
                      "https://static01.nyt.com/images/2022/09/16/arts/16CAMERON1/16CAMERON1-mediumSquareAt3X.jpg"
                    }
                    alt="Attachment"
                    width={500}
                    height={500}
                    className="sm:max-w-[200px] rounded-md mb-2"
                  />
                )}
                {message.text && <p>{message.text}</p>}
              </div>
            </div>
          ))}
        </div>
      )}
      <FormProvider {...methods}>
        <MessageInput onSendMessage={handleSendMessage} />
      </FormProvider>
    </div>
  );
};
export default ChatContainer;
