import { create } from "zustand";
type UserInfoType = {
  userId: string;
  email?: string;
  image?: string;
  name?: string;
};
type AuthState = {
  userInfo: UserInfoType;
  setUserInfo: (userInfo: UserInfoType) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  userInfo: { userId: "", email: "", image: "", name: "" },

  setUserInfo: (userInfo: UserInfoType) => {
    set({ userInfo: userInfo });
  },
}));
