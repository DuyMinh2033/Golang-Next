"use client";
import React from "react";

const Header = () => {
  const handleOnclick = () => {
    console.log("hello");
  };
  return <div onClick={handleOnclick}>Header</div>;
};

export default Header;
