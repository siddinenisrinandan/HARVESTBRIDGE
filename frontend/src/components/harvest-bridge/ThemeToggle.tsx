import React, { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

export const ThemeToggle: React.FC = () => {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("harvest_theme");
      if (saved) return saved === "dark";
      return document.documentElement.classList.contains("dark");
    }
    return false;
  });

  useEffect(() => {
    if (isDark) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("harvest_theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("harvest_theme", "light");
    }
  }, [isDark]);

  return (
    <button
      type="button"
      onClick={() => setIsDark(!isDark)}
      aria-label="Toggle dark mode"
      className="relative flex items-center w-14 h-7 p-0.5 rounded-full bg-emerald-950/90 dark:bg-zinc-800 border border-emerald-900/60 dark:border-zinc-700 transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 dark:focus:ring-offset-zinc-900"
    >
      {/* Sliding pill indicator */}
      <span
        className={`absolute top-0.5 w-6 h-6 rounded-full transition-transform duration-200 ease-in-out flex items-center justify-center ${
          isDark
            ? "translate-x-7 bg-zinc-950 text-emerald-400 border border-zinc-700"
            : "translate-x-0 bg-emerald-600 text-white shadow-md"
        }`}
      >
        {isDark ? (
          <Moon className="w-3.5 h-3.5 stroke-[2.2]" />
        ) : (
          <Sun className="w-3.5 h-3.5 stroke-[2.2]" />
        )}
      </span>

      {/* Background static icons */}
      <div className="flex items-center justify-between w-full px-1.5 pointer-events-none text-zinc-400">
        <Sun className="w-3.5 h-3.5 opacity-40" />
        <Moon className="w-3.5 h-3.5 opacity-40 text-emerald-200" />
      </div>
    </button>
  );
};
