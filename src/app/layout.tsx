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

// The app behaves like a native app on phones: no pinch zoom and no auto-zoom when an input is focused.
export const viewport: Viewport = {
  themeColor: "#F5F6F8",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

// iOS ignores user-scalable=no, so block Safari's pinch gestures in the installed (standalone) app.
const blockPinchZoom = `if(matchMedia("(display-mode: standalone)").matches||navigator.standalone){["gesturestart","gesturechange"].forEach(function(t){document.addEventListener(t,function(e){e.preventDefault()},{passive:false})})}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Vercel Deployment Protection requires credentials for the manifest request. */}
        <link rel="manifest" href="/manifest.webmanifest" crossOrigin="use-credentials" />
        <script dangerouslySetInnerHTML={{ __html: blockPinchZoom }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
