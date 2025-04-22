import { create } from "zustand";
type UserInfoType = {
  userId: string;
};
type AuthState = {
  userInfo: UserInfoType;
  setUserInfo: ({ userId }: UserInfoType) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  userInfo: { userId: "" },

  setUserInfo: ({ userId }: UserInfoType) => {
    set({ userInfo: { userId } });
  },
}));
