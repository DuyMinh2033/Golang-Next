/* eslint-disable react-hooks/exhaustive-deps */
"use client";
import Button from "@/app/common/components/Button";
import Input from "@/app/common/components/input";
// import Input from "@/app/common/components/input";
import { useAuthStore } from "@/app/store/auth";
import { Camera, Mail, User } from "lucide-react";
import Image from "next/image";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";

const ProfilePage = () => {
  const { userInfo } = useAuthStore();

  const {
    formState: { isDirty },
    reset,
    control,
    watch,
  } = useForm({
    mode: "onChange",
    //resolver: yupResolver(schemaChat),
    defaultValues: { name: "", image: "", email: "" },
  });

  useEffect(() => {
    if (userInfo.userId) {
      reset(userInfo);
    }
  }, [userInfo]);

  console.log("test", watch(["name"]));

  console.log("🚀 ~ ProfilePage ~ userInfo:", userInfo);
  return (
    <div className="h-screen pt-20">
      <div className="max-w-2xl mx-auto p-4 py-8">
        <div className="bg-base-300 rounded-xl p-6 space-y-8">
          <div className="text-center">
            <h1 className="text-2xl font-semibold ">Profile</h1>
            <p className="mt-2">Your profile information</p>
          </div>

          <div className="flex flex-col items-center gap-4">
            <div className="relative">
              <Image
                width={500}
                height={500}
                src={
                  userInfo.image
                    ? userInfo.image
                    : "https://static01.nyt.com/images/2022/09/16/arts/16CAMERON1/16CAMERON1-mediumSquareAt3X.jpg"
                }
                alt="Profile"
                className="size-32 rounded-full object-cover border-4 "
              />

              <label
                htmlFor="avatar-upload"
                className={`
                  absolute bottom-0 right-0 
                  bg-base-content hover:scale-105
                  p-2 rounded-full cursor-pointer 
                  transition-all duration-200
                `}
              >
                <Camera className="w-5 h-5 text-base-200" />
                <input
                  type="file"
                  id="avatar-upload"
                  className="hidden"
                  accept="image/*"
                  //   onChange={handleImageUpload}
                  //   disabled={isUpdatingProfile}
                />
              </label>
            </div>
            <p className="text-sm text-zinc-400">
              {/* {isUpdatingProfile
                ? "Uploading..."
                : "Click the camera icon to update your photo"} */}
            </p>
          </div>

          <div className="space-y-6">
            <div className="space-y-1.5">
              <div className="text-sm text-zinc-400 flex items-center gap-2">
                <User className="w-4 h-4" />
                Full Name
              </div>
              <Controller
                control={control}
                name="name"
                render={({ field }) => (
                  <Input
                    {...field}
                    className="dark:!border-gray-500 border-[2px]"
                  />
                )}
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-sm text-zinc-400 flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email Address
              </div>
              <Controller
                control={control}
                name="email"
                render={({ field }) => (
                  <Input
                    {...field}
                    className="dark:!border-gray-500 border-[2px]"
                  />
                )}
              />
            </div>
          </div>
          <Button
            label="Update Profile"
            disabled={!isDirty}
            className="bg-red-500"
          />

          <div className="bg-base-300 rounded-xl p-6">
            <h2 className="text-lg font-medium  mb-4">Account Information</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between py-2 border-b border-zinc-700">
                <span>Member Since</span>
                {/* <span>{authUser.createdAt?.split("T")[0]}</span> */}
              </div>
              <div className="flex items-center justify-between py-2">
                <span>Account Status</span>
                <span className="text-green-500">Active</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
export default ProfilePage;
