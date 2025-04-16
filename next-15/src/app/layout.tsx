import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Header from "./common/components/header";
import { Toaster } from "react-hot-toast";
import QueryClientProviderWrapper from "./QueryClientProviderWrapper";
import AuthSyncProvider from "./common/auth";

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
          <Header />
          <AuthSyncProvider>{children}</AuthSyncProvider>
          <Toaster />
        </QueryClientProviderWrapper>
      </body>
    </html>
  );
}
