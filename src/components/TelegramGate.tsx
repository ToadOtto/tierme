"use client";

import { Layers, Send } from "lucide-react";
import { useApp } from "./AppProvider";
import { LanguageToggle } from "./LanguageToggle";

export function TelegramGate() {
  const { t } = useApp();
  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME?.replace(
    /^@/,
    ""
  );
  const botUrl = botUsername ? `https://t.me/${botUsername}` : null;

  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-5 relative">
      <div className="absolute top-4 right-4">
        <LanguageToggle />
      </div>

      <div
        className="w-full max-w-md rounded-2xl p-6 sm:p-8 border shadow-2xl text-center space-y-5"
        style={{
          backgroundColor: "var(--bg-secondary)",
          borderColor: "var(--border)",
        }}
      >
        <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-500 via-amber-400 to-blue-500 flex items-center justify-center shadow-lg">
          <Layers className="w-8 h-8 text-white" />
        </div>

        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight">
            {t.telegramOnlyTitle}
          </h1>
          <p className="text-sm leading-relaxed opacity-80">
            {t.telegramOnlyDesc}
          </p>
        </div>

        <div className="grid grid-cols-5 gap-1.5 py-2">
          {[
            { label: "S", color: "#ff595e" },
            { label: "A", color: "#ff924c" },
            { label: "B", color: "#ffca3a" },
            { label: "C", color: "#8ac926" },
            { label: "D", color: "#1982c4" },
          ].map((tier) => (
            <div
              key={tier.label}
              className="h-9 rounded-lg font-extrabold text-slate-950 flex items-center justify-center text-sm shadow-sm"
              style={{ backgroundColor: tier.color }}
            >
              {tier.label}
            </div>
          ))}
        </div>

        {botUrl ? (
          <a
            href={botUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl font-semibold text-white bg-blue-500 hover:bg-blue-600 active:scale-[0.99] transition shadow-md"
          >
            <Send className="w-4 h-4" />
            {t.openInTelegram}
          </a>
        ) : (
          <p className="text-xs opacity-60 px-2">{t.botNotConfiguredHint}</p>
        )}
      </div>
    </div>
  );
}
