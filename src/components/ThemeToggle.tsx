"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

export function ThemeToggle() {
  const [dark, setDark] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setDark(document.documentElement.classList.contains("dark"));
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    setDark(next);
    if (next) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("gp-theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("gp-theme", "light");
    }
  };

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Toggle dark or light mode"
      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border border-[#d5dcd8] dark:border-[#253330] bg-white dark:bg-[#121a18] text-[#102420] dark:text-[#eef3f1] hover:border-blue-600/50 dark:hover:border-blue-400/50 hover:bg-[#eff2f0] dark:hover:bg-[#192422] active:scale-[0.98] transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0f766e]"
    >
      {mounted && dark ? (
        <>
          <Sun className="w-3.5 h-3.5 text-amber-400" />
          <span className="hidden sm:inline">Light</span>
        </>
      ) : (
        <>
          <Moon className="w-3.5 h-3.5 text-[#4b5f5a] dark:text-[#98aca7]" />
          <span className="hidden sm:inline">Dark</span>
        </>
      )}
    </button>
  );
}
