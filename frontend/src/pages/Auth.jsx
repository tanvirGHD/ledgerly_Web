import { useEffect, useRef, useState } from "react";
import { useNavigate, Link, Navigate, useSearchParams } from "react-router-dom";
import { toast } from "sonner";
import { ArrowLeft, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import api, { apiErrorMessage } from "../lib/api";
import Logo from "../components/Logo";
import ThemeToggle from "../components/ThemeToggle";

const OAUTH_MESSAGES = {
  unavailable: "Google sign-in is not configured yet. Use email and password for now.",
  cancelled: "Google sign-in was cancelled.",
  invalid_state: "That Google sign-in attempt expired. Please try again.",
  unverified_email: "Your Google email is not verified, so we couldn't sign you in with Google.",
  conflict: "That email is already linked to a different Google account.",
  failed: "Google sign-in could not be completed. Please try again.",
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
    if (oauth) toast.error(OAUTH_MESSAGES[oauth] || OAUTH_MESSAGES.failed);
    if (searchParams.get("session") === "expired") {
      toast.info("Your session expired. Please sign in again.");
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
        toast.success("Welcome back");
        navigate("/dashboard");
      } else if (mode === "signup") {
        if (!displayName.trim()) throw new Error("Please enter your name");
        if (password !== confirmPassword) throw new Error("Passwords do not match");
        await signUp(displayName.trim(), email.trim(), password);
        toast.success("Account created");
        navigate("/dashboard");
      } else if (mode === "forgot") {
        const res = await api.post("/auth/forgot-password", { email: email.trim() });
        setNotice(res.data.message);
        toast.success("Check your inbox");
      } else {
        if (password !== confirmPassword) throw new Error("Passwords do not match");
        await api.post("/auth/reset-password", { token: resetToken, newPassword: password });
        toast.success("Password reset. You can sign in now.");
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
    signin: ["Welcome back", "Sign in to keep your ledger moving."],
    signup: ["Create your account", "Start making sense of your money today."],
    forgot: ["Reset your password", "Enter your email and we'll send reset instructions if an account exists."],
    reset: ["Choose a new password", "Set a secure new password below. This link works once."],
  };

  return (
    <div className="min-h-screen px-4 py-6 text-paper-200 sm:px-6 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(420px,520px)] lg:gap-10 lg:px-8">
      <div className="hidden flex-col justify-between py-8 lg:flex">
        <Logo />
        <div className="stagger max-w-xl">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-500">Financial clarity</p>
          <h1 className="mt-5 font-display text-5xl font-bold leading-[0.98] text-paper-100 xl:text-6xl">
            A better relationship with money.
          </h1>
          <p className="mt-6 max-w-md text-base leading-7 text-paper-400">
            Track spending, set goals, monitor salary flow, and keep your habits intentional with a
            cleaner financial system.
          </p>
        </div>
        <ul className="grid max-w-lg gap-3 text-sm text-paper-400">
          {[
            "Track expenses with context, not confusion.",
            "Build monthly budgets that actually fit your life.",
            "Review your finances in one place, from any device.",
          ].map((point) => (
            <li key={point} className="flex items-start gap-3 rounded-2xl border border-ink-700/70 bg-ink-900/60 p-3.5">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-gold-500/15 text-gold-500" aria-hidden="true">✓</span>
              <span>{point}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-col justify-center py-8 lg:max-w-none">
        <div className="mb-7 flex items-center justify-between lg:hidden">
          <Logo />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link to="/" className="text-sm text-paper-400 transition hover:text-gold-400">Back home</Link>
          </div>
        </div>

        <div className="rise-in rounded-[28px] border border-ink-700/70 bg-ink-900/80 p-5 shadow-[0_30px_70px_rgba(4,13,10,0.28)] backdrop-blur-sm sm:p-7">
          {mode === "signin" || mode === "signup" ? (
            <div className="mb-7 flex border-b border-ink-700/60" role="tablist" aria-label="Authentication mode">
              {["signin", "signup"].map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => setMode(m)}
                  className={`flex-1 pb-3 text-sm font-semibold transition-colors ${
                    mode === m ? "border-b-2 border-gold-500 text-gold-500" : "text-paper-400 hover:text-paper-100"
                  }`}
                >
                  {m === "signin" ? "Sign in" : "Create account"}
                </button>
              ))}
            </div>
          ) : (
            <button type="button" onClick={() => setMode("signin")} className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-paper-400 transition hover:text-gold-400">
              <ArrowLeft size={16} aria-hidden="true" /> Back to sign in
            </button>
          )}

          <div className="mb-6">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gold-500/10 text-gold-500">
              {mode === "forgot" ? <Mail size={20} aria-hidden="true" /> : <LockKeyhole size={20} aria-hidden="true" />}
            </div>
            <h1 className="font-display text-3xl font-semibold text-paper-100">{headings[mode][0]}</h1>
            <p className="mt-2 text-sm leading-6 text-paper-400">{headings[mode][1]}</p>
          </div>

          {notice && (
            <p className="mb-5 rounded-xl border border-gold-500/25 bg-gold-500/10 p-3 text-sm leading-relaxed text-gold-400" role="status">
              {notice}
            </p>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "signup" && (
              <label className="block text-sm">
                <span className="field-label">Display name</span>
                <input required autoComplete="name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="input" placeholder="Your name" />
              </label>
            )}

            {mode !== "reset" && (
              <label className="block text-sm">
                <span className="field-label">Email</span>
                <input type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className="input" placeholder="you@example.com" />
              </label>
            )}

            {mode === "reset" && !resetToken && (
              <p className="rounded-xl border border-brick-500/30 bg-brick-500/10 p-3 text-sm text-brick-400" role="alert">
                This reset link is missing or has already been used. Request a new one to continue.
              </p>
            )}

            {(mode === "signin" || mode === "signup" || mode === "reset") && (
              <label className="block text-sm">
                <span className="field-label">{mode === "reset" ? "New password" : "Password"}</span>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={mode === "signin" ? undefined : 8}
                    autoComplete={mode === "signin" ? "current-password" : "new-password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="input pr-11"
                    placeholder={mode === "signin" ? "Your password" : "At least 8 characters"}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-paper-400 transition hover:text-paper-100"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>
            )}

            {(mode === "signup" || mode === "reset") && (
              <label className="block text-sm">
                <span className="field-label">Confirm password</span>
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="input"
                  placeholder="Repeat your password"
                />
              </label>
            )}

            <button
              disabled={busy || (mode === "reset" && !resetToken)}
              className="btn-primary w-full !rounded-full !py-3"
            >
              {busy
                ? "Please wait…"
                : mode === "signin"
                  ? "Sign in"
                  : mode === "signup"
                    ? "Create account"
                    : mode === "forgot"
                      ? "Send reset link"
                      : "Reset password"}
            </button>
          </form>

          {(mode === "signin" || mode === "signup") && (
            <>
              <div className="my-5 flex items-center gap-3 text-[10px] font-medium uppercase tracking-[0.2em] text-paper-600" aria-hidden="true">
                <span className="h-px flex-1 bg-ink-700" />
                Or
                <span className="h-px flex-1 bg-ink-700" />
              </div>
              <button
                type="button"
                onClick={signInWithGoogle}
                className="flex w-full items-center justify-center gap-3 rounded-full border border-ink-700 bg-ink-950/60 py-3 text-sm font-semibold text-paper-100 transition hover:border-gold-500/40 hover:bg-ink-800"
              >
                <GoogleMark />
                Continue with Google
              </button>
            </>
          )}

          {mode === "signin" && (
            <button type="button" onClick={() => setMode("forgot")} className="mt-5 block w-full text-center text-sm text-paper-400 transition hover:text-gold-400">
              Forgot password?
            </button>
          )}
        </div>

        <p className="mt-6 text-center text-xs text-paper-600">
          Your financial data stays scoped to your Ledgerly account.
        </p>
      </div>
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
