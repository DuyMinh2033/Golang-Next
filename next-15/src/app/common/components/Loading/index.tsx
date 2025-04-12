import { Loader } from "lucide-react";
import React from "react";

const Loading = () => {
  return (
    <div className="h-[100vh] w-full flex justify-center items-center bg-white/5 fixed z-[1000]">
      <Loader className="animate-spin size-12 z-50" />
    </div>
  );
};

export default Loading;
