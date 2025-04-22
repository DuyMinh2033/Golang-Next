import { create } from "zustand";

type ChatType = {
  selectedUser: string;
  setSelectedUser: (value: string) => void;
};

export const useChat = create<ChatType>((set) => ({
  selectedUser: "",
  setSelectedUser: (value) => {
    set({ selectedUser: value });
  },
}));
