"use client";

import { Send } from "lucide-react";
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
        <img
          src="/logo.png"
          alt={t.appName}
          className="mx-auto w-16 h-16 rounded-2xl object-cover ring-1 ring-white/25"
        />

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
            { label: "S", color: "#f49597" },
            { label: "A", color: "#f6b889" },
            { label: "B", color: "#f6e38b" },
            { label: "C", color: "#a4e59e" },
            { label: "D", color: "#92c5f7" },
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
            className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-xl font-semibold text-neutral-900 bg-[#92c5f7] hover:bg-[#a6cff9] active:scale-[0.99] transition shadow-md"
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
