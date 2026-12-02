"use client";

import { useEffect } from "react";
import { Moon, Sun } from "lucide-react";

const STORAGE_KEY = "inkwell-theme";

function applyTheme(theme) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme;
}

/**
 * Light/dark toggle. Both icons are always rendered and swapped with the
 * `dark:` variant, so there is no client state to hydrate and no blank or
 * wrong icon on first paint. The initial theme is set by the inline script in
 * layout.tsx (saved choice, else the OS setting).
 */
export function ThemeToggle() {
  // Until the user picks a theme explicitly, keep following the OS setting.
  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const onSystemChange = () => {
      try {
        if (localStorage.getItem(STORAGE_KEY)) return;
      } catch {
        // storage blocked: keep following the OS
      }
      applyTheme(media.matches ? "dark" : "light");
    };

    // Keep several open tabs in sync.
    const onStorage = (event) => {
      if (event.key !== STORAGE_KEY) return;
      if (event.newValue === "light" || event.newValue === "dark") {
        applyTheme(event.newValue);
      } else {
        applyTheme(media.matches ? "dark" : "light");
      }
    };

    media.addEventListener("change", onSystemChange);
    window.addEventListener("storage", onStorage);
    return () => {
      media.removeEventListener("change", onSystemChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  function toggle() {
    const next =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // storage blocked: the choice applies until reload
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      title="Toggle light/dark theme"
      aria-label="Toggle light or dark theme"
      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-border text-zinc-600 transition hover:bg-surface-muted hover:text-foreground dark:text-zinc-400"
    >
      <Sun className="hidden h-4 w-4 dark:block" aria-hidden="true" />
      <Moon className="h-4 w-4 dark:hidden" aria-hidden="true" />
    </button>
  );
}
