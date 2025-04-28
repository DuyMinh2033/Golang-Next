"use server";

import { fetcher } from "@/app/api/useApi";
import { LoginRequest } from "../(page)/login/page";

export const handleLogin = async (values: LoginRequest) => {
  const response = await fetcher("/auth/sign-in", {
    method: "POST",
    body: values,
  });
  return response;
};

export const handleGetDetailUser = async () => {
  return await fetcher("/auth/get-user");
};

export const handleLogout = async ({}) => {
  return await fetcher("/auth/logout");
};

export const handleAddFriends = async (value: { email: string }) => {
  return await fetcher("/friend/add-friend", { body: value });
};

export const handleUploadImg = async (file: string) => {
  const data = await fetch("http://localhost:3000/api/upload", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ file }),
  });
  return await data.json();
};
