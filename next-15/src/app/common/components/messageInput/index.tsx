"use client";
import { useRef, ChangeEvent } from "react";
import { Image as IMG, Send, X } from "lucide-react";
import toast from "react-hot-toast";
import Image from "next/image";
import { Controller, useFormContext } from "react-hook-form";
import { useMutation } from "@tanstack/react-query";

export interface FormValues {
  text: string;
  image?: string;
}

type MessageInputPropsType = {
  onSendMessage: ({ text, image }: FormValues) => void;
};

const MessageInput: React.FC<MessageInputPropsType> = ({ onSendMessage }) => {
  const {
    handleSubmit,
    control,
    setValue,
    formState: { isValid },
    watch,
  } = useFormContext<FormValues>();
  const { mutate, isPending } = useMutation({
    mutationFn: async (file: string) => {
      const data = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ file }),
      });
      return await data.json();
    },
  });

  const loadImg = async (file: File | null | undefined) => {
    if (file && file.type.startsWith("image/")) {
      const reader = new FileReader();
      console.log("file", file);
      reader.onloadend = () => {
        const base64String = reader.result as string;
        mutate(base64String, {
          onSuccess: (data) => {
            setValue("image", data?.url || "");
            toast.success("Image pasted from clipboard!");
          },
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [image] = watch(["image"]);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    loadImg(file);
  };

  const removeImage = () => {
    setValue("image", "");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <div className="p-4 w-full">
      {isPending ? (
        <div className="mb-3 w-20 h-20 rounded-lg border border-zinc-700 flex justify-center items-center">
          <span className="loading loading-spinner text-primary" />
        </div>
      ) : (
        <>
          {image && (
            <div className="mb-3 flex items-center gap-2">
              <div className="relative">
                <Image
                  src={image}
                  height={500}
                  width={500}
                  alt="Preview"
                  className="w-20 h-20 object-cover rounded-lg border border-zinc-700"
                />
                <button
                  onClick={removeImage}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-base-300 flex items-center justify-center"
                  type="button"
                >
                  <X className="size-3" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
      <form
        onSubmit={handleSubmit(onSendMessage)}
        className="flex items-center gap-2"
      >
        <div className="flex-1 flex gap-2">
          <Controller
            name="text"
            control={control}
            render={({ field: { value, onChange } }) => (
              <input
                value={value}
                onChange={onChange}
                onPaste={(e) => {
                  const file = e.clipboardData.files?.[0];
                  loadImg(file);
                }}
                type="text"
                className="w-full input input-bordered rounded-lg input-sm sm:input-md"
                placeholder="Type a message..."
              />
            )}
          />

          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handleImageChange}
          />

          <button
            type="button"
            className={`hidden sm:flex btn btn-circle ${
              image ? "text-emerald-500" : "text-zinc-400"
            }`}
            onClick={() => fileInputRef.current?.click()}
          >
            <IMG size={20} />
          </button>
        </div>
        <button
          type="submit"
          className="btn btn-sm btn-circle"
          disabled={!isValid || isPending}
        >
          <Send size={22} />
        </button>
      </form>
    </div>
  );
};

export default MessageInput;
