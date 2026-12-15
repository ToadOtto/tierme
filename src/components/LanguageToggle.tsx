"use client";

import { useApp } from "./AppProvider";

export function LanguageToggle() {
  const { locale, setLocale } = useApp();

  return (
    <div
      className="inline-flex items-center rounded-lg p-0.5 text-xs font-semibold border"
      style={{
        backgroundColor: "var(--bg-secondary)",
        borderColor: "var(--border)",
      }}
      role="group"
      aria-label="Language switcher"
    >
      <button
        type="button"
        onClick={() => setLocale("ru")}
        className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
          locale === "ru"
            ? "bg-[#92c5f7] text-neutral-900 shadow-sm"
            : "opacity-70 hover:opacity-100"
        }`}
      >
        RU
      </button>
      <button
        type="button"
        onClick={() => setLocale("en")}
        className={`px-2 py-1 rounded-md transition-colors cursor-pointer ${
          locale === "en"
            ? "bg-[#92c5f7] text-neutral-900 shadow-sm"
            : "opacity-70 hover:opacity-100"
        }`}
      >
        EN
      </button>
    </div>
  );
}
