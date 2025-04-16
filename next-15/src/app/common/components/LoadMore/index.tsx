import { Loader } from "lucide-react";
import React from "react";

const LoadMore = () => {
  return (
    <div className="absolute left-[50%] -translate-x-[50%]">
      <Loader className="animate-spin size-4 z-50" />
    </div>
  );
};

export default LoadMore;
