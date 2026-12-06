import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Loader2, Smartphone } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Google's standard "G" mark for the sign-in button (as Google's branding guidelines ask). */
const GoogleG = () => (
  <svg viewBox="0 0 48 48" className="w-5 h-5" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
  </svg>
);

const CARD =
  "w-full max-w-[480px] mx-auto my-auto bg-white dark:bg-zinc-900 border border-zinc-200/90 dark:border-zinc-800 rounded-3xl p-6 sm:p-9 shadow-xl shadow-emerald-950/[0.03]";

export const GoogleSignInCard: React.FC = () => {
  const { authStatus, pendingAccount, googleReady, signInWithGoogle, sendPhoneCode, confirmPhoneCode, finishProfile } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // phone OTP sign-in
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [codeSent, setCodeSent] = useState(false);

  // first-time profile
  const [role, setRole] = useState<"farmer" | "buyer" | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");

  useEffect(() => {
    if (authStatus === "signedIn") navigate("/dashboard", { replace: true });
  }, [authStatus, navigate]);

  useEffect(() => {
    if (pendingAccount) {
      setName(pendingAccount.name ?? "");
      setPhone(pendingAccount.phone ?? "");
    }
  }, [pendingAccount]);

  const onGoogle = async () => {
    setBusy(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const code = (err as { code?: string })?.code ?? "";
      setError(
        code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request"
          ? "Sign-in was closed. Please try again."
          : code === "auth/popup-blocked"
            ? "Your browser blocked the Google window. Allow pop-ups for this site and try again."
            : err instanceof Error
              ? err.message
              : "Could not sign in. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  const firebaseMessage = (err: unknown, fallback: string) => {
    const code = (err as { code?: string })?.code ?? "";
    if (code === "auth/invalid-verification-code") return "Wrong code. Please check the SMS and try again.";
    if (code === "auth/code-expired") return "This code has expired. Please send a new one.";
    if (code === "auth/invalid-phone-number") return "Enter a valid 10-digit mobile number.";
    if (code === "auth/too-many-requests") return "Too many tries. Please wait a while and try again.";
    if (code === "auth/billing-not-enabled" || code === "auth/quota-exceeded" || code === "auth/operation-not-allowed")
      return "SMS sign-in is not available right now. Please use Google sign-in.";
    return err instanceof Error ? err.message : fallback;
  };

  const onSendCode = async () => {
    const digits = mobile.replace(/\D/g, "").slice(-10);
    if (!/^[6-9]\d{9}$/.test(digits)) return setError("Enter a valid 10-digit mobile number.");
    setBusy(true);
    setError(null);
    try {
      await sendPhoneCode(digits);
      setCodeSent(true);
      setOtp("");
    } catch (err) {
      setError(firebaseMessage(err, "Could not send the code. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const onVerifyCode = async () => {
    if (!/^\d{6}$/.test(otp)) return setError("Enter the 6-digit code from the SMS.");
    setBusy(true);
    setError(null);
    try {
      await confirmPhoneCode(otp);
    } catch (err) {
      setError(firebaseMessage(err, "Could not verify the code. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const onFinish = async (e: React.FormEvent) => {
    e.preventDefault();
    const digits = phone.replace(/\D/g, "").slice(-10);
    if (!role) return setError("Choose Farmer or Buyer.");
    if (!name.trim()) return setError("Enter your name.");
    if (digits.length !== 10) return setError("Enter a 10-digit mobile number.");
    setBusy(true);
    setError(null);
    try {
      await finishProfile({ role, name: name.trim(), phone: `+91 ${digits}`, location: location.trim() });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const phoneLocked = pendingAccount?.provider === "phone";

  if (authStatus === "checking" || authStatus === "signedIn") {
    return (
      <div className={`${CARD} flex items-center justify-center gap-2 text-sm text-zinc-500`}>
        <Loader2 className="w-4 h-4 animate-spin" /> Signing you in…
      </div>
    );
  }

  // ---------- first time: farmer or buyer ----------
  if (authStatus === "needsProfile") {
    return (
      <form onSubmit={onFinish} className={`${CARD} space-y-5`}>
        <div>
          <h2 className="text-2xl font-extrabold text-zinc-900 dark:text-zinc-50">One last step</h2>
          <p className="text-sm text-zinc-500 mt-1">{pendingAccount?.email || pendingAccount?.phone}</p>
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm font-bold">I am a</Label>
          <div className="grid grid-cols-2 gap-2.5">
            {(["farmer", "buyer"] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRole(r)}
                className={`h-14 rounded-2xl border text-base font-bold transition-colors ${
                  role === r
                    ? "border-[#256c43] bg-emerald-50 dark:bg-emerald-950/40 text-[#1E5E3A] dark:text-emerald-300"
                    : "border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-300"
                }`}
              >
                {r === "farmer" ? "🌾 Farmer" : "🛒 Buyer"}
              </button>
            ))}
          </div>
          <p className="text-xs text-zinc-400">This can't be changed later.</p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="su-name" className="text-sm font-bold">Name</Label>
          <Input id="su-name" value={name} onChange={(e) => setName(e.target.value)} className="h-12 rounded-xl text-base" />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="su-phone" className="text-sm font-bold">Mobile number</Label>
          <div className="flex items-center gap-2">
            <span className="h-12 px-3 flex items-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm font-bold">+91</span>
            <Input
              id="su-phone"
              inputMode="numeric"
              value={phoneLocked ? phone.replace(/^\+91\s*/, "") : phone}
              onChange={(e) => setPhone(e.target.value)}
              readOnly={phoneLocked}
              placeholder="98450 12345"
              className={`h-12 rounded-xl text-base ${phoneLocked ? "bg-zinc-50 dark:bg-zinc-800/60 text-zinc-500" : ""}`}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="su-loc" className="text-sm font-bold">Village / District</Label>
          <Input id="su-loc" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Mandya, Karnataka" className="h-12 rounded-xl text-base" />
        </div>

        {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
        <Button type="submit" disabled={busy} className="w-full h-12 rounded-2xl bg-[#1E5E3A] hover:bg-[#164c2d] text-white text-base font-bold">
          {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : "Start"}
        </Button>
      </form>
    );
  }

  // ---------- signed out ----------
  return (
    <div className={`${CARD} space-y-6`}>
      <div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900 dark:text-zinc-50">Welcome</h2>
        <p className="text-sm text-zinc-500 mt-1">Sign in to sell or buy harvest.</p>
      </div>

      {googleReady ? (
        <button
          type="button"
          onClick={onGoogle}
          disabled={busy}
          className="w-full h-14 rounded-2xl border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-800 hover:bg-zinc-50 dark:hover:bg-zinc-700 flex items-center justify-center gap-3 text-base font-bold text-zinc-800 dark:text-zinc-100 shadow-xs disabled:opacity-60"
        >
          {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <GoogleG />}
          <span>Continue with Google</span>
        </button>
      ) : (
        <p className="text-sm font-semibold text-amber-700 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-2xl p-4">
          Google sign-in is not set up yet. Add the Firebase settings to frontend/.env.
        </p>
      )}

      {googleReady && (
        <>
          <div className="flex items-center gap-3 text-xs font-semibold text-zinc-400">
            <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-700" /> or <span className="h-px flex-1 bg-zinc-200 dark:bg-zinc-700" />
          </div>

          {!codeSent ? (
            <div className="space-y-2.5">
              <Label htmlFor="mobile" className="text-sm font-bold">Mobile number</Label>
              <div className="flex items-center gap-2">
                <span className="h-12 px-3 flex items-center rounded-xl bg-zinc-100 dark:bg-zinc-800 text-sm font-bold">+91</span>
                <Input
                  id="mobile"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && onSendCode()}
                  placeholder="98450 12345"
                  className="h-12 rounded-xl text-base"
                />
              </div>
              <Button type="button" onClick={onSendCode} disabled={busy} className="w-full h-12 rounded-2xl bg-[#1E5E3A] hover:bg-[#164c2d] text-white text-base font-bold gap-2">
                {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : <Smartphone className="w-5 h-5" />}
                Send OTP
              </Button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <Label htmlFor="otp" className="text-sm font-bold">Enter the 6-digit code sent to +91 {mobile.replace(/\D/g, "").slice(-10)}</Label>
              <Input
                id="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                onKeyDown={(e) => e.key === "Enter" && onVerifyCode()}
                placeholder="••••••"
                className="h-12 rounded-xl text-center text-xl tracking-[0.5em] font-bold"
              />
              <Button type="button" onClick={onVerifyCode} disabled={busy} className="w-full h-12 rounded-2xl bg-[#1E5E3A] hover:bg-[#164c2d] text-white text-base font-bold">
                {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : "Verify & continue"}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setCodeSent(false);
                  setOtp("");
                  setError(null);
                }}
                className="w-full text-sm font-semibold text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200"
              >
                Change number / send again
              </button>
            </div>
          )}
        </>
      )}

      {error && <p className="text-sm font-semibold text-red-600">{error}</p>}
      <div id="recaptcha-box" />
    </div>
  );
};
