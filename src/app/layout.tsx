import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MINGNAV CVAP Exam Platform",
  description:
    "HKSI / CVAP Virtual Asset Bilingual Mock Examination Platform",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
