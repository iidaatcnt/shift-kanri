import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geist = Geist({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "シフト管理システム",
  description: "アルバイトのシフト管理システム",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ja" className={geist.className}>
      <body className="min-h-screen bg-gray-50">{children}</body>
    </html>
  );
}
