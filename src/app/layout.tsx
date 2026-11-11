import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  ...(process.env.NEXT_PUBLIC_SITE_URL ? { metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL), alternates: { canonical: "/" } } : {}),
  title: "Hesab | Personal finance in toman",
  description: "Track income and expenses in toman, organize transactions with tags, and understand your spending with Jalali calendar insights.",
  openGraph: {
    title: "Hesab | Personal finance in toman",
    description: "Track income and expenses in toman and understand your spending with Jalali calendar insights.",
    type: "website",
  },
  twitter: { card: "summary", title: "Hesab | Personal finance in toman", description: "Track income and expenses in toman with Jalali calendar insights." },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
