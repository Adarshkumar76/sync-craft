import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/features/auth";

export const metadata: Metadata = {
  title: "Sync-Craft | Collaborative Real-Time IDE",
  description: "Offline-first, browser-based, real-time collaborative IDE with CRDT synchronization and container execution",
  icons: {
    icon: "/logo.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-[#000000] text-[#EDEDED] antialiased">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
