"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";

export type Theme = "dark" | "light";

interface ThemeContextValue {
  theme: Theme;
  setTheme: (next: Theme) => void;
  toggleTheme: () => Theme;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: "dark",
  setTheme: () => {},
  toggleTheme: () => "dark",
});

function applyDomTheme(next: Theme) {
  const root = document.documentElement;
  if (next === "dark") {
    root.classList.add("dark");
    root.style.colorScheme = "dark";
  } else {
    root.classList.remove("dark");
    root.style.colorScheme = "light";
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>("dark");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("portfolio-theme");
      if (saved === "light" || saved === "dark") {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setThemeState(saved);
        applyDomTheme(saved);
        return;
      }
    } catch {
      // ignore storage errors
    }
    applyDomTheme("dark");
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    applyDomTheme(next);
    try {
      window.localStorage.setItem("portfolio-theme", next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    let next: Theme = "dark";
    setThemeState((prev) => {
      next = prev === "dark" ? "light" : "dark";
      applyDomTheme(next);
      try {
        window.localStorage.setItem("portfolio-theme", next);
      } catch {
        // ignore storage errors
      }
      return next;
    });
    return next;
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
