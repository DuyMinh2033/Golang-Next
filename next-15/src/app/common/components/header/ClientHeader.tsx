"use client";
import dynamic from "next/dynamic";
import Loading from "../Loading";

const ClientHeader = dynamic(() => import("./index"), {
  ssr: false,
  loading: () => <Loading />,
});

export default ClientHeader;
