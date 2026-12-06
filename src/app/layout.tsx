import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "Ruhana AI · Expressive AI avatars for businesses",
    template: "%s · Ruhana AI",
  },
  description:
    "Create expressive AI avatars for your business. Real-time video agents that look, listen and talk like real people, on screens, kiosks, apps and websites.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  openGraph: {
    title: "Ruhana AI · Expressive AI avatars for businesses",
    description: "Real-time video agents that look, listen and talk like real people. Talk to one now.",
    type: "website",
  },
  icons: {
    icon: [{ url: "/icon.svg?v=ruhana-mark-1", type: "image/svg+xml" }],
    shortcut: "/icon.svg?v=ruhana-mark-1",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
