/* eslint-disable @typescript-eslint/no-explicit-any */
import { create } from "zustand";

type ChatType = {
  selectedUser: string;
  setSelectedUser: (value: string) => void;
  messages: any[];
  setMessages: (data: any[] | ((prev: any[]) => any[])) => void;
};

export const useChat = create<ChatType>((set) => ({
  selectedUser: "",
  messages: [],
  setSelectedUser: (value) => {
    set({ selectedUser: value });
  },
  setMessages: (dataOrUpdater) =>
    set((state) => ({
      messages:
        typeof dataOrUpdater === "function"
          ? dataOrUpdater(state.messages)
          : dataOrUpdater,
    })),
}));  
