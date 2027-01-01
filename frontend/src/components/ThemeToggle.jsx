import { useState } from "react";
import { Moon, Sun } from "lucide-react";

export default function ThemeToggle({ className = "" }) {
  const [light, setLight] = useState(() => document.documentElement.dataset.theme === "light");

  function toggle() {
    const next = light ? "dark" : "light";
    setLight(next === "light");
    localStorage.setItem("ledgerly_theme_v2", next);
    document.documentElement.dataset.theme = next;
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={`rounded-xl p-2 text-paper-400 transition hover:bg-ink-800 hover:text-paper-100 ${className}`}
      aria-label={`Switch to ${light ? "dark" : "light"} theme`}
      title={`Switch to ${light ? "dark" : "light"} theme`}
    >
      {light ? <Moon size={18} aria-hidden="true" /> : <Sun size={18} aria-hidden="true" />}
    </button>
  );
}
