import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SetorAja - Kelola Sampah Jadi Berkah",
  description: "Sistem Manajemen Bank Sampah RW06",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
