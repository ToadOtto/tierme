import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { AppProvider } from "@/components/AppProvider";
import { DesktopWindowShell } from "@/components/DesktopWindowShell";
import { LiquidRainbowBackground } from "@/components/LiquidRainbowBackground";
import "./globals.css";

export const metadata: Metadata = {
  title: "TierMe — Тир-листы и рейтинги",
  description:
    "Telegram Mini App для создания тир-листов и рейтингов игр, аниме, сериалов, еды и любых других вещей.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <Script
          src="https://telegram.org/js/telegram-web-app.js"
          strategy="beforeInteractive"
        />
      </head>
      <body className="antialiased selection:bg-[#92c5f7]/30">
        <LiquidRainbowBackground />
        <div aria-hidden="true" className="tg-top-inset-bar" />
        <AppProvider>
          <DesktopWindowShell>{children}</DesktopWindowShell>
        </AppProvider>
      </body>
    </html>
  );
}
