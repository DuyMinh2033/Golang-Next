import { create } from "zustand";
type UserInfoType = {
  userId: string;
};
type AuthState = {
  isLoggedIn: boolean;
  setIsLoggedIn: (isLogin: boolean) => void;
  userInfo: UserInfoType;
  setUserInfo: ({ userId }: UserInfoType) => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  isLoggedIn: false,
  userInfo: { userId: "" },
  setIsLoggedIn: (isLogin) => {
    set({ isLoggedIn: isLogin });
  },
  setUserInfo: ({ userId }: UserInfoType) => {
    set({ userInfo: { userId } });
  },
}));
