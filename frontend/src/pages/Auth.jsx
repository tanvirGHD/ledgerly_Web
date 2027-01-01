import { useEffect, useRef, useState } from "react";
import { useNavigate, Link, Navigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api, { apiErrorMessage } from "../lib/api";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";
import LanguageSwitcher from "../components/LanguageSwitcher";
import { useLanguage } from "../context/LanguageContext";
import { useGsapEntrance } from "../lib/motion";

const OAUTH_MESSAGE_KEYS = {
  unavailable: "auth2.oauth.unavailable",
  cancelled: "auth2.oauth.cancelled",
  invalid_state: "auth2.oauth.invalidState",
  unverified_email: "auth2.oauth.unverifiedEmail",
  conflict: "auth2.oauth.conflict",
  failed: "auth2.oauth.failed",
};

export default function Auth() {
  const [searchParams] = useSearchParams();
  const initialMode = ["signup", "forgot", "reset"].includes(searchParams.get("mode"))
    ? searchParams.get("mode")
    : "signin";
  const [mode, setMode] = useState(initialMode);
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetToken, setResetToken] = useState(() => searchParams.get("token") || "");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const { user, loading, signIn, signUp, signInWithGoogle } = useAuth();
  const { t, lang } = useLanguage();
  const rootRef = useRef(null);
  useGsapEntrance(rootRef, "[data-animate]", [lang, mode]);
  const navigate = useNavigate();
  const handledParams = useRef(false);

  useEffect(() => {
    const existing = document.querySelector('meta[name="robots"]');
    const meta = existing || document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    if (!existing) document.head.appendChild(meta);
    return () => {
      if (!existing) meta.remove();
    };
  }, []);

  useEffect(() => {
    if (handledParams.current) return;
    handledParams.current = true;
    const oauth = searchParams.get("oauth");
    if (oauth) toast.error(t(OAUTH_MESSAGE_KEYS[oauth] || OAUTH_MESSAGE_KEYS.failed));
    if (searchParams.get("session") === "expired") {
      toast.info(t("auth2.sessionExpired"));
    }
    if (oauth || searchParams.get("token")) {
      // Keep the reset token only in memory, not in the address bar/history.
      window.history.replaceState({}, document.title, "/auth");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!loading && user) return <Navigate to="/dashboard" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    setNotice("");
    setBusy(true);
    try {
      if (mode === "signin") {
        await signIn(email.trim(), password);
        toast.success(t("auth.welcomeBack"));
        navigate("/dashboard");
      } else if (mode === "signup") {
        if (!displayName.trim()) throw new Error(t("auth2.enterName"));
        if (password !== confirmPassword) throw new Error(t("auth2.passwordsMismatch"));
        await signUp(displayName.trim(), email.trim(), password);
        toast.success(t("auth2.accountCreated"));
        navigate("/dashboard");
      } else if (mode === "forgot") {
        const res = await api.post("/auth/forgot-password", { email: email.trim() });
        setNotice(lang === "bn" ? t("auth2.forgotNotice") : res.data.message);
        toast.success(t("auth2.checkInbox"));
      } else {
        if (password !== confirmPassword) throw new Error(t("auth2.passwordsMismatch"));
        await api.post("/auth/reset-password", { token: resetToken, newPassword: password });
        toast.success(t("auth2.passwordResetDone"));
        setPassword("");
        setConfirmPassword("");
        setResetToken("");
        setMode("signin");
      }
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const headings = {
    signin: [t("auth.welcomeBack"), t("auth.signInSub")],
    signup: [t("auth.createAccount"), t("auth.signUpSub")],
    forgot: [t("auth.forgotTitle"), t("auth.forgotSub")],
    reset: [t("auth.resetTitle"), t("auth.forgotSub")],
  };

  const isAuthMode = mode === "signin" || mode === "signup";

  return (
    <div ref={rootRef} className="min-h-screen bg-ink-950 text-paper-200 lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel — desktop */}
      <aside className="relative hidden overflow-hidden lg:block" aria-hidden="true">
        <img src="/ledger-art.svg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#03130c]/85 via-transparent to-[#03130c]/30" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Logo light />
          <div className="max-w-lg">
            <p className="text-[11px] font-semibold uppercase tracking-[0.28em] text-emerald-200/90">
              {t("auth.panelKicker")}
            </p>
            <p className="mt-5 font-display text-[44px] font-semibold leading-[1.04] tracking-[-0.03em] text-white xl:text-[52px]">
              {t("auth.panelTitleA")}
              <br />
              {t("auth.panelTitleB")} <span className="font-serif-accent text-emerald-200">{t("auth.panelAccent")}</span>
            </p>
            <p className="mt-5 max-w-md text-[15px] leading-7 text-white/70">
              {t("auth.panelBody")}
            </p>
            <ul className="mt-8 flex flex-wrap gap-2.5">
              {[t("auth.pill1"), t("auth.pill2"), t("auth.pill3"), t("auth.pill4")].map((item) => (
                <li
                  key={item}
                  className="rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-[13px] font-medium text-white backdrop-blur-md"
                >
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-[13px] text-white/55">
            {t("auth.privateNote")}
          </p>
        </div>
      </aside>

      {/* Form column */}
      <main className="relative flex min-h-screen flex-col">
        {/* Mobile brand banner */}
        <div className="relative overflow-hidden lg:hidden">
          <img src="/ledger-art.svg" alt="" className="h-44 w-full object-cover object-[50%_72%]" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#03130c]/80 via-[#03130c]/10 to-transparent" />
          <div className="absolute inset-x-0 top-0 flex items-center justify-between px-5 pt-5">
            <Logo light />
            <ThemeToggle className="!text-white hover:!bg-white/15" />
          </div>
          <p className="absolute inset-x-5 bottom-9 font-display text-[26px] font-semibold leading-tight tracking-[-0.02em] text-white">
            {t("auth.panelTitleA")} {t("auth.panelTitleB")} <span className="font-serif-accent text-emerald-200">{t("auth.panelAccent")}</span>
          </p>
        </div>

        <div className="mx-auto flex w-full max-w-[440px] flex-1 flex-col justify-center px-5 pb-10 pt-2 sm:px-6 lg:py-12">
          <div data-animate className="-mt-7 rounded-3xl border border-ink-700 bg-ink-900 p-6 shadow-[0_24px_60px_-24px_rgba(11,30,21,0.28)] sm:p-8 lg:mt-0">
            {isAuthMode ? (
              <div
                className="mb-8 grid grid-cols-2 gap-1 rounded-xl bg-ink-800 p-1"
                role="tablist"
                aria-label={t("auth2.modeAria")}
              >
                {["signin", "signup"].map((m) => (
                  <button
                    key={m}
                    type="button"
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => setMode(m)}
                    className={`h-10 rounded-[9px] text-sm font-semibold transition-all ${
                      mode === m
                        ? "bg-ink-900 text-paper-100 shadow-[0_1px_3px_rgba(11,30,21,0.14)]"
                        : "text-paper-400 hover:text-paper-100"
                    }`}
                  >
                    {m === "signin" ? t("common.signIn") : t("auth.createBtn")}
                  </button>
                ))}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setMode("signin")}
                className="mb-8 inline-flex items-center gap-2 text-sm font-medium text-paper-400 transition hover:text-gold-500"
              >
                <ArrowLeft size={16} aria-hidden="true" /> {t("auth.backToSignIn")}
              </button>
            )}

            <div className="mb-7">
              <h1 className="font-display text-[28px] font-semibold leading-tight tracking-[-0.025em] text-paper-100">
                {headings[mode][0]}
              </h1>
              <p className="mt-2 text-sm leading-6 text-paper-400">{headings[mode][1]}</p>
            </div>

            {notice && (
              <p
                className="mb-6 rounded-xl border border-gold-500/25 bg-gold-500/[0.07] px-4 py-3 text-sm leading-relaxed text-gold-600"
                role="status"
              >
                {notice}
              </p>
            )}

            {isAuthMode && (
              <>
                <button
                  type="button"
                  onClick={signInWithGoogle}
                  className="btn-secondary !h-12 w-full !text-[15px]"
                >
                  <GoogleMark />
                  {t("auth.google")}
                </button>
                <div
                  className="my-6 flex items-center gap-4 text-[11px] font-medium uppercase tracking-[0.18em] text-paper-600"
                  aria-hidden="true"
                >
                  <span className="h-px flex-1 bg-ink-700" />
                  {t("auth.orEmail")}
                  <span className="h-px flex-1 bg-ink-700" />
                </div>
              </>
            )}

            <form onSubmit={handleSubmit} className="space-y-5" noValidate={false}>
              {mode === "signup" && (
                <div>
                  <label htmlFor="auth-name" className="field-label">{t("auth.fullName")}</label>
                  <input
                    id="auth-name"
                    required
                    autoComplete="name"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    className="input"
                    placeholder={t("auth.yourName")}
                  />
                </div>
              )}

              {mode !== "reset" && (
                <div>
                  <label htmlFor="auth-email" className="field-label">{t("auth.email")}</label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="input"
                    placeholder={t("auth2.emailPlaceholder")}
                  />
                </div>
              )}

              {mode === "reset" && !resetToken && (
                <p className="rounded-xl border border-brick-500/30 bg-brick-500/[0.07] px-4 py-3 text-sm leading-relaxed text-brick-500" role="alert">
                  {t("auth2.resetLinkMissing")}
                </p>
              )}

              {(mode === "signin" || mode === "signup" || mode === "reset") && (
                <div>
                  <div className="mb-2 flex items-baseline justify-between">
                    <label htmlFor="auth-password" className="text-[13px] font-medium text-paper-200">
                      {mode === "reset" ? t("auth.newPassword") : t("auth.password")}
                    </label>
                    {mode === "signin" && (
                      <button
                        type="button"
                        onClick={() => setMode("forgot")}
                        className="text-[13px] font-medium text-gold-500 transition hover:text-gold-400"
                      >
                        {t("auth.forgot")}
                      </button>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={mode === "signin" ? undefined : 8}
                      autoComplete={mode === "signin" ? "current-password" : "new-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="input !pr-12"
                      placeholder={mode === "signin" ? t("auth.password") : t("auth.passwordHint")}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-paper-600 transition hover:bg-ink-800 hover:text-paper-100"
                      aria-label={showPassword ? t("auth.hidePassword") : t("auth.showPassword")}
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
              )}

              {(mode === "signup" || mode === "reset") && (
                <div>
                  <label htmlFor="auth-confirm" className="field-label">{t("auth.confirmPassword")}</label>
                  <input
                    id="auth-confirm"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="input"
                    placeholder={t("auth.repeatPassword")}
                  />
                </div>
              )}

              <button
                disabled={busy || (mode === "reset" && !resetToken)}
                className="btn-primary !h-12 w-full !text-[15px]"
              >
                {busy
                  ? t("common.loading")
                  : mode === "signin"
                    ? t("auth.signInBtn")
                    : mode === "signup"
                      ? t("auth.createBtn")
                      : mode === "forgot"
                        ? t("auth.sendReset")
                        : t("auth.resetBtn")}
              </button>
            </form>

            {isAuthMode && (
              <p className="mt-7 text-center text-sm text-paper-400">
                {mode === "signin" ? (
                  <>
                    {t("auth.noAccount")}{" "}
                    <button type="button" onClick={() => setMode("signup")} className="font-semibold text-gold-500 transition hover:text-gold-400">
                      {t("auth.createBtn")}
                    </button>
                  </>
                ) : (
                  <>
                    {t("auth.haveAccount")}{" "}
                    <button type="button" onClick={() => setMode("signin")} className="font-semibold text-gold-500 transition hover:text-gold-400">
                      {t("common.signIn")}
                    </button>
                  </>
                )}
              </p>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between px-1 text-[13px] text-paper-600">
            <Link to="/" className="inline-flex items-center gap-1.5 font-medium transition hover:text-gold-500">
              <ArrowLeft size={14} aria-hidden="true" /> {t("common.backHome")}
            </Link>
            <span className="hidden items-center gap-1.5 sm:inline-flex">
              <LockKeyhole size={13} aria-hidden="true" /> {t("auth.secureNote")}
            </span>
            <span className="flex items-center gap-3">
              <Link to="/privacy" className="font-medium transition hover:text-gold-500">{t("legal.privacy")}</Link>
              <Link to="/terms" className="font-medium transition hover:text-gold-500">{t("legal.terms")}</Link>
            </span>
            <span className="flex items-center gap-2">
              <LanguageSwitcher />
              <span className="hidden lg:block">
                <ThemeToggle />
              </span>
            </span>
          </div>
        </div>
      </main>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.7-.4-3.9z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34.3 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C36.9 39.2 44 34 44 24c0-1.3-.1-2.7-.4-3.9z" />
    </svg>
  );
}
