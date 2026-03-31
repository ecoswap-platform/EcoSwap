"use client";
// Shared hook for notification preferences.
// Persisted in localStorage so it survives page reloads.
// NotificationBell and NavbarUserMenu both consume this hook.

import { useState, useEffect, useCallback } from "react";

const STORAGE_KEY = "ecoswap-notif-enabled";

export function useNotificationPrefs() {
  const [enabled, setEnabledState] = useState(true);

  // Read from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved !== null) setEnabledState(saved === "true");
    } catch {}
  }, []);

  const setEnabled = useCallback((val: boolean) => {
    setEnabledState(val);
    try { localStorage.setItem(STORAGE_KEY, String(val)); } catch {}
    // Dispatch a custom event so other instances of the hook on the same page sync
    window.dispatchEvent(new CustomEvent("ecoswap-notif-pref", { detail: val }));
  }, []);

  const toggle = useCallback(() => setEnabled(!enabled), [enabled, setEnabled]);

  // Listen for changes made by other hook instances on the same page
  useEffect(() => {
    const handler = (e: Event) => {
      setEnabledState((e as CustomEvent<boolean>).detail);
    };
    window.addEventListener("ecoswap-notif-pref", handler);
    return () => window.removeEventListener("ecoswap-notif-pref", handler);
  }, []);

  return { enabled, setEnabled, toggle };
}
