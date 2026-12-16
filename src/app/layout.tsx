import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { AppProvider } from "@/components/AppProvider";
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
        <div
          className="desktop-app-stage relative z-10 min-h-dvh"
          style={{ paddingTop: "var(--app-top-inset)" }}
        >
          <div className="desktop-app-shell">
            <div id="app-scroll-container" className="desktop-app-scroll">
              <AppProvider>{children}</AppProvider>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
