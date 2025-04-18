import React from "react";

const Loading = () => {
  return (
    <div className="h-[100vh] inset-0 w-full flex justify-center items-center bg-white/5 fixed z-[10000]">
      <span className="loading loading-dots loading-xl z-[10000]" />
    </div>
  );
};

export default Loading;
