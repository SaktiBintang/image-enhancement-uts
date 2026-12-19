import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Image Enhancement · UTS Pengolahan Citra · Universitas Mercu Buana",
  description: "Aplikasi peningkatan kualitas citra: point processing, histogram equalization, filtering spasial, dan domain frekuensi.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
