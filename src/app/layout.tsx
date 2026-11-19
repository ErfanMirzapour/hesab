import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hesab | Personal finance in toman",
  robots: { index: false, follow: false },
  icons: {
    icon: { url: "/icons/hesab-192.png", sizes: "192x192", type: "image/png" },
    apple: { url: "/icons/hesab-180.png", sizes: "180x180", type: "image/png" },
  },
};

export const viewport: Viewport = { themeColor: "#F5F6F8" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Vercel Deployment Protection requires credentials for the manifest request. */}
        <link rel="manifest" href="/manifest.webmanifest" crossOrigin="use-credentials" />
      </head>
      <body>{children}</body>
    </html>
  );
}
