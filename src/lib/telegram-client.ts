import type { TelegramUser } from "./types";

export interface TelegramWebApp {
  initData: string;
  initDataUnsafe?: {
    user?: TelegramUser;
    start_param?: string;
  };
  colorScheme?: "light" | "dark";
  themeParams?: Record<string, string>;
  platform?: string;
  isFullscreen?: boolean;
  safeAreaInset?: { top: number; bottom: number; left: number; right: number };
  contentSafeAreaInset?: { top: number; bottom: number; left: number; right: number };
  ready: () => void;
  expand: () => void;
  requestFullscreen?: () => void;
  exitFullscreen?: () => void;
  close?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  onEvent?: (eventType: string, callback: () => void) => void;
  offEvent?: (eventType: string, callback: () => void) => void;
  isVersionAtLeast?: (version: string) => boolean;
  disableVerticalSwipes?: () => void;
  enableClosingConfirmation?: () => void;
  openTelegramLink?: (url: string) => void;
  BackButton?: {
    show: () => void;
    hide: () => void;
    onClick: (cb: () => void) => void;
    offClick: (cb: () => void) => void;
  };
  HapticFeedback?: {
    impactOccurred: (style: "light" | "medium" | "heavy" | "rigid" | "soft") => void;
    notificationOccurred: (type: "error" | "success" | "warning") => void;
    selectionChanged: () => void;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebApp;
    };
  }
}

export function getTelegramWebApp(): TelegramWebApp | null {
  if (typeof window === "undefined") return null;
  return window.Telegram?.WebApp ?? null;
}

export function isDesktopTelegramPlatform(platform?: string): boolean {
  const p = (platform ?? "").toLowerCase();
  if (p === "android" || p === "android_x" || p === "ios") {
    return false;
  }
  if (
    p === "tdesktop" ||
    p === "macos" ||
    p === "web" ||
    p === "weba" ||
    p === "unigram"
  ) {
    return true;
  }
  return (
    typeof window !== "undefined" &&
    !window.matchMedia?.("(hover: none) and (pointer: coarse)").matches &&
    window.screen.width >= 900
  );
}

export function isDevBypassClient(): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    process.env.NEXT_PUBLIC_DEV_AUTH_BYPASS === "true"
  );
}

export function getAuthHeader(): string | null {
  const tg = getTelegramWebApp();
  if (tg?.initData && tg.initData.length > 0) {
    return `tma ${tg.initData}`;
  }
  if (isDevBypassClient()) {
    return "dev-bypass";
  }
  return null;
}

export function triggerHaptic(
  kind: "light" | "medium" | "selection" | "success" | "error" = "light"
) {
  try {
    const haptic = getTelegramWebApp()?.HapticFeedback;
    if (!haptic) return;
    if (kind === "selection") {
      haptic.selectionChanged();
    } else if (kind === "success" || kind === "error") {
      haptic.notificationOccurred(kind);
    } else {
      haptic.impactOccurred(kind);
    }
  } catch {
    // Ignore haptic errors on desktop/unsupported clients
  }
}
