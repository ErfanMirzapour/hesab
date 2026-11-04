import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hesab",
  description: "Personal finance in toman",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
