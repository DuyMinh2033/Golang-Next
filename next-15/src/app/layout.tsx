import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import QueryClientProviderWrapper from "./QueryClientProviderWrapper";
import Loading from "./common/components/Loading";
import dynamic from "next/dynamic";

const Header = dynamic(() => import("./common/components/header"), {
  loading: () => <Loading />,
});

const AuthSyncProvider = dynamic(() => import("./common/auth"), {
  loading: () => <Loading />,
});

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
