"use client";

import { useEffect } from "react";

/**
 * ThemeProvider — place this in your root layout.tsx wrapping {children}.
 * It reads localStorage on mount and applies/maintains the "dark" class on <html>.
 * This runs before first paint so there's no flash.
 */
export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const saved = localStorage.getItem("ecoswap-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = saved ? saved === "dark" : prefersDark;
    document.documentElement.classList.toggle("dark", isDark);
  }, []);

  return <>{children}</>;
}