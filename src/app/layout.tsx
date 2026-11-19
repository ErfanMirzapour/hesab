import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hesab | Personal finance in toman",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
