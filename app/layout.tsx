import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "太陽とかげの一日 | 小学3年 理科",
  description: "太陽を動かして、影の向きと長さの変化を観察する学習教材です。",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
