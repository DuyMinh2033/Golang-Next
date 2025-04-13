"use client";

import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import AuthSync from "./common/auth";
import { usePathname } from "next/navigation";
import Header from "./common/components/header";
import { Toaster } from "react-hot-toast";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const queryClient = new QueryClient();
const HIDDEN_HEADER_PATHS = new Set(["/login", "/sign-up"]);

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const IgnoreCheckAuth = HIDDEN_HEADER_PATHS.has(pathname);

  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <QueryClientProvider client={queryClient}>
          {!IgnoreCheckAuth && <AuthSync />}
          <Header />
          {children}
          <Toaster />
        </QueryClientProvider>
      </body>
    </html>
  );
}
