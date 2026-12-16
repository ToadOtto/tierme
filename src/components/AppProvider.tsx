"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { dictionaries, type Dictionary, type Locale } from "@/lib/i18n";
import {
  getTelegramWebApp,
  isDesktopTelegramPlatform,
  isDevBypassClient,
} from "@/lib/telegram-client";
import type { TelegramUser } from "@/lib/types";

interface ToastMessage {
  id: number;
  text: string;
  tone: "info" | "success" | "error";
}

interface AppContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: Dictionary;
  isReady: boolean;
  isAuthorized: boolean;
  isDevBypass: boolean;
  tgUser: TelegramUser | null;
  startParam: string | null;
  hasBooted: boolean;
  markBooted: () => void;
  showToast: (text: string, tone?: "info" | "success" | "error") => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const LANG_STORAGE_KEY = "tierme_locale";

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("ru");
  const [isReady, setIsReady] = useState(false);
  const [isAuthorized, setIsAuthorized] = useState(false);
  const [isDevBypass, setIsDevBypass] = useState(false);
  const [tgUser, setTgUser] = useState<TelegramUser | null>(null);
  const [startParam, setStartParam] = useState<string | null>(null);
  const [hasBooted, setHasBooted] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const markBooted = useCallback(() => {
    setHasBooted(true);
  }, []);

  // Restore saved locale (defaults to Russian)
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
      if (saved === "ru" || saved === "en") {
        setLocaleState(saved);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const setLocale = useCallback((loc: Locale) => {
    setLocaleState(loc);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, loc);
      document.documentElement.lang = loc;
    } catch {
      // Ignore
    }
  }, []);

  // Initialize Telegram WebApp SDK
  useEffect(() => {
    const tg = getTelegramWebApp();
    if (tg && tg.initData && tg.initData.length > 0) {
      const syncTopInset = () => {
        const total =
          (tg.safeAreaInset?.top ?? 0) + (tg.contentSafeAreaInset?.top ?? 0);
        if (total > 0) {
          document.documentElement.style.setProperty(
            "--app-top-inset",
            `${total}px`
          );
        } else {
          document.documentElement.style.removeProperty("--app-top-inset");
        }
      };

      try {
        tg.ready();
        tg.expand();
        tg.disableVerticalSwipes?.();
        tg.setHeaderColor?.("#161616");
        tg.setBackgroundColor?.("#161616");
        if (
          isDesktopTelegramPlatform(tg.platform) &&
          !tg.isFullscreen &&
          typeof tg.requestFullscreen === "function"
        ) {
          tg.requestFullscreen();
        }
        syncTopInset();
      } catch {
        // Ignore SDK quirks on older Telegram versions
      }

      const insetEvents = [
        "fullscreenChanged",
        "safeAreaChanged",
        "contentSafeAreaChanged",
        "viewportChanged",
      ];
      for (const evt of insetEvents) {
        tg.onEvent?.(evt, syncTopInset);
      }

      setTgUser(tg.initDataUnsafe?.user ?? null);
      setStartParam(tg.initDataUnsafe?.start_param ?? null);
      setIsAuthorized(true);
      setIsDevBypass(false);
      setIsReady(true);

      return () => {
        for (const evt of insetEvents) {
          tg.offEvent?.(evt, syncTopInset);
        }
      };
    }

    if (isDevBypassClient()) {
      setTgUser({
        id: 999999001,
        first_name: "Local Dev",
        username: "tierme_dev",
      });
      setIsAuthorized(true);
      setIsDevBypass(true);
      setIsReady(true);
      return;
    }

    setIsAuthorized(false);
    setIsDevBypass(false);
    setIsReady(true);
  }, []);

  const showToast = useCallback(
    (text: string, tone: "info" | "success" | "error" = "info") => {
      const id = Date.now();
      setToast({ id, text, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 2800);
    },
    []
  );

  const value = useMemo<AppContextValue>(
    () => ({
      locale,
      setLocale,
      t: dictionaries[locale],
      isReady,
      isAuthorized,
      isDevBypass,
      tgUser,
      startParam,
      hasBooted,
      markBooted,
      showToast,
    }),
    [
      locale,
      setLocale,
      isReady,
      isAuthorized,
      isDevBypass,
      tgUser,
      startParam,
      hasBooted,
      markBooted,
      showToast,
    ]
  );

  return (
    <AppContext.Provider value={value}>
      {children}
      {toast && (
        <div
          className="desktop-toast-pos fixed left-1/2 -translate-x-1/2 z-[100] px-4 pointer-events-none w-full max-w-sm flex justify-center"
          style={{ top: "calc(0.75rem + var(--app-top-inset))" }}
        >
          <div
            className={`px-4 py-2.5 rounded-xl text-sm font-medium shadow-xl backdrop-blur-md border transition-all ${
              toast.tone === "error"
                ? "bg-[#2b1d1f]/95 text-[#f7b8ba] border-[#f49597]/40"
                : toast.tone === "success"
                  ? "bg-[#1d2b21]/95 text-[#b7edb2] border-[#a4e59e]/40"
                  : "bg-[#1f1f1f]/95 text-neutral-100 border-white/15"
            }`}
          >
            {toast.text}
          </div>
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
