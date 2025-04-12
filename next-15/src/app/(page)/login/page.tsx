/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";

import { schemaLogin } from "./schema";
import { yupResolver } from "@hookform/resolvers/yup";
import { useMutation } from "@tanstack/react-query";
import { fetcher } from "@/app/api/useApi";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/app/store/auth";
import AuthImagePattern from "@/app/common/components/imagePattern";
import toast, { Toaster } from "react-hot-toast";

type LoginRequest = {
  email: string;
  password: string;
};

const handleLogin = async (values: LoginRequest) => {
  const response = await fetcher("/auth/sign-in", {
    method: "POST",
    body: values,
  });
  return response;
};

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const router = useRouter();
  const { isLoggedIn, setIsLoggedIn } = useAuthStore();
  const { mutate } = useMutation({
    mutationFn: handleLogin,
  });

  const {
    handleSubmit,
    control,
    formState: { errors, isValid },
  } = useForm({
    mode: "onChange",
    resolver: yupResolver(schemaLogin),
    defaultValues: { email: "minh2@gmail.com", password: "12345678" },
  });

  const handleSubmitForm = (values: { email: string; password: string }) => {
    mutate(values, {
      onSuccess: (data) => {
        if (data) {
          toast.success("Login successful");
          setIsLoggedIn(true);
        }
      },
      onError: () => {
        toast.error("Login fail");
      },
    });
  };

  // useEffect(() => {
  //   if (isLoggedIn) {
  //     router.push("/");
  //   }
  // }, [isLoggedIn]);

  return (
    <div className="h-screen w-full grid grid-cols-2">
      <div className="flex flex-col justify-center items-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center mb-8">
            <div className="flex flex-col items-center gap-2 group">
              <div
                className="size-20 rounded-md bg-primary/10 flex items-center justify-center group-hover:bg-primary/20
              transition-colors"
              >
                <Image
                  src="https://static01.nyt.com/images/2022/09/16/arts/16CAMERON1/16CAMERON1-mediumSquareAt3X.jpg"
                  width={500}
                  height={500}
                  className="rounded-md"
                  alt="avatar"
                />
              </div>
              <h1 className="text-2xl font-bold mt-2">Welcome Back</h1>
              <p className="text-base-content/60">Sign in to your account</p>
            </div>
          </div>
          {/* Form */}
          <form onSubmit={handleSubmit(handleSubmitForm)} className="space-y-7">
            <div className="form-control flex flex-col gap-2">
              <label className="label">
                <span className="label-text font-medium">Email</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-base-content/40 z-40" />
                </div>
                <Controller
                  name="email"
                  control={control}
                  render={({ field }) => (
                    <input
                      type="email"
                      className={`input input-bordered w-full pl-10`}
                      placeholder="you@example.com"
                      {...field}
                    />
                  )}
                />
                {errors.email && (
                  <p className="absolute text-[13px] pt-1 pl-[13px] text-red-500">
                    {errors.email.message}
                  </p>
                )}
              </div>
            </div>

            <div className="form-control flex flex-col gap-2">
              <label className="label">
                <span className="label-text font-medium">Password</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-base-content/40 z-40" />
                </div>
                <Controller
                  name="password"
                  control={control}
                  render={({ field }) => (
                    <input
                      type={`${showPassword ? "text" : "password"}`}
                      className={`input input-bordered w-full pl-10`}
                      placeholder="••••••••"
                      {...field}
                    />
                  )}
                />
                {errors.password && (
                  <p className="absolute text-[13px] pt-1 pl-[13px] text-red-500">
                    {errors.password.message}
                  </p>
                )}
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 pr-3 flex items-center"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5 text-base-content/40" />
                  ) : (
                    <Eye className="h-5 w-5 text-base-content/40" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn-primary w-full mt-3"
              disabled={!isValid}
            >
              Submit
            </button>
          </form>
          <div className="text-center">
            <p className="text-base-content/60">
              Don&apos;t have an account?{" "}
              <Link href="/sign-up" className="link link-primary">
                Create account
              </Link>
            </p>
          </div>
        </div>
      </div>
      <AuthImagePattern title="Join our community" subtitle="sub" />
    </div>
  );
}
