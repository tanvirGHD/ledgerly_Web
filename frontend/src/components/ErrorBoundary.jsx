import { Component } from "react";
import { settingsShell } from "../i18n/settingsShell";

// Rendered outside LanguageProvider, so read the saved language directly.
function strings() {
  let lang = "en";
  try {
    lang = localStorage.getItem("ledgerly_lang") === "bn" ? "bn" : "en";
  } catch {
    lang = "en";
  }
  return { ...settingsShell.en, ...settingsShell[lang] };
}

export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const t = strings();
    return (
      <div className="flex min-h-screen items-center justify-center bg-ink-950 px-6 text-center text-paper-200">
        <div><p className="font-display text-3xl text-paper-100">{t["error.title"]}</p><p className="mt-3 text-sm text-paper-400">{t["error.body"]}</p><div className="mt-6 flex justify-center gap-3"><button onClick={() => window.location.reload()} className="rounded-lg bg-gold-500 px-4 py-2 text-sm font-medium text-ink-950">{t["error.tryAgain"]}</button><a href="/" className="rounded-lg border border-ink-700 px-4 py-2 text-sm text-paper-200">{t["error.goHome"]}</a></div></div>
      </div>
    );
  }
}
