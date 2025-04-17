import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "./common/components/header";
import { Toaster } from "react-hot-toast";
import QueryClientProviderWrapper from "./QueryClientProviderWrapper";
import AuthSyncProvider from "./common/auth";
import { Suspense } from "react";
import Loading from "./common/components/Loading";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <QueryClientProviderWrapper>
          <Suspense fallback={<Loading />}>
            <Header />
            <AuthSyncProvider>{children}</AuthSyncProvider>
            <Toaster />
          </Suspense>
        </QueryClientProviderWrapper>
      </body>
    </html>
  );
}
