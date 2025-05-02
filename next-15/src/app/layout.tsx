import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import QueryClientProviderWrapper from "./QueryClientProviderWrapper";
import Loading from "./common/components/Loading";
import dynamic from "next/dynamic";
import ClientHeader from "./common/components/header/ClientHeader";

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

const setThemeScript = `
  try {
    const theme = localStorage.getItem('theme') || 'cupcake';
    document.documentElement.setAttribute('data-theme', theme);
  } catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: setThemeScript }} />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <QueryClientProviderWrapper>
          <ClientHeader />
          <AuthSyncProvider>{children}</AuthSyncProvider>
          <Toaster />
        </QueryClientProviderWrapper>
      </body>
    </html>
  );
}
