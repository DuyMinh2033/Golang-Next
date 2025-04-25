/* eslint-disable react-hooks/exhaustive-deps */
"use client";
import { fetcher } from "@/app/api/useApi";
import ChatHeader from "@/app/common/components/chatheader";
import MessageInput, { FormValues } from "@/app/common/components/messageInput";
import MessageSkeleton from "@/app/common/components/skeletor/MessageSkeleton ";
import { useChat } from "@/app/store/useChat";
import { useMutation, useQuery } from "@tanstack/react-query";
import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { schemaChat } from "./schema";
import LoadMore from "@/app/common/components/LoadMore";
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
    resolver: yupResolver(schemaChat),
    defaultValues: { text: "", image: "" },
  });
  const ignoreScrollToMessage = useRef(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const { selectedUser, messages, setMessages } = useChat();

  const { userInfo } = useAuthStore();
  const messageEndRef = useRef<HTMLDivElement | null>(null);
  const [page, setPage] = useState(0);

  const scrollHeightBefore = useRef<number>(0);
  const [hasMoreMessages, setHasMoreMessages] = useState(true);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["get-chat-details", selectedUser, page],
    queryFn: async () =>
      await fetcher("/message/get-details", {
        method: "POST",
        body: { page, limit: 10, receiverId: selectedUser },
      }),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 5,
    enabled: !!selectedUser && !!userInfo.userId,
  });

  const { mutate, isPending } = useMutation({
    mutationFn: async (values: RequestType) => {
      return await fetcher("/message/send-message", { body: values });
    },
  });

  const handleSendMessage = ({ text, image }: FormValues) => {
    if (!selectedUser) return;
    if (page > 0) {
      setPage(0);
    }
    mutate(
      {
        receiverId: selectedUser,
        text,
        image,
      },
      {
        onSuccess: (data) => {
          if (ignoreScrollToMessage.current) {
            ignoreScrollToMessage.current = false;
          }
          methods.setValue("text", "");
          methods.setValue("image", "");
          setMessages((prev) => [...prev, data?.data]);
        },
      }
    );
  };

  useEffect(() => {
    if (data?.data) {
      setMessages(page === 0 ? data.data : [...data.data, ...messages]);
    } else if (data?.data === null && hasMoreMessages) {
      setHasMoreMessages(false);
    }
  }, [data?.data]);

  useEffect(() => {
    if (
      !ignoreScrollToMessage.current &&
      messageEndRef.current &&
      messages.length > 0
    ) {
      messageEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const target = e.currentTarget;
    if (target.scrollTop === 0 && hasMoreMessages) {
      ignoreScrollToMessage.current = true;
      scrollHeightBefore.current = target.scrollHeight;
      setPage((prev) => prev + 1);
    }
  };

  useLayoutEffect(() => {
    // run before dom is rendered
    if (ignoreScrollToMessage.current && containerRef.current && page > 0) {
      console.log("run at useLayoutEffect");
      const current = containerRef.current;
      const newScrollHeight = current.scrollHeight;
      const diff = newScrollHeight - scrollHeightBefore.current;
      current.scrollTop = diff;
    }
  }, [messages]);

  return (
    <div className="flex-1 flex flex-col overflow-auto">
      <ChatHeader />
      {page === 0 && isLoading ? (
        <MessageSkeleton />
      ) : (
        <div
          ref={containerRef}
          className="flex-1 overflow-y-auto p-4 space-y-4 relative"
          onScroll={handleScroll}
        >
          {isFetching && page > 0 && <LoadMore />}
          {messages.length > 0 &&
            messages.map((message: Response, index) => (
              <div
                key={index}
                className={`chat ${
                  message.receiverId !== selectedUser
                    ? "chat-start"
                    : "chat-end"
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
                <div className="chat-bubble flex flex-col break-words whitespace-pre-wrap">
                  {message?.image && (
                    <Image
                      src={message?.image}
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
          {isPending && (
            <p className="right-14  text-sm absolute">sending...</p>
          )}
        </div>
      )}
      <FormProvider {...methods}>
        <MessageInput onSendMessage={handleSendMessage} />
      </FormProvider>
    </div>
  );
};
export default ChatContainer;
