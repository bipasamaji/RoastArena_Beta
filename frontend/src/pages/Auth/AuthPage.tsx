import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Mail, ArrowRight, X } from "lucide-react";
import { apiFetch, getGoogleOAuthUrl } from "../../services/api";
import { persistAccessToken } from "../../store";

interface AuthPageProps {
  isOpen: boolean;
  onClose: () => void;
}

type AuthMode = "login" | "signup";
type AuthStep = "options" | "email" | "otp";

interface RequestOtpResponse {
  challengeId: string;
  resendAfterSec?: number;
}

interface VerifyOtpResponse {
  accessToken?: string;
  token?: string;
  user?: unknown;
}

function GoogleIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
      <path fill="#EA4335" d="M24 9.5c3.14 0 5.95 1.08 8.17 2.85l6.1-6.1C34.46 3.09 29.5 1 24 1 14.82 1 7.07 6.48 3.72 14.22l7.13 5.54C12.6 13.39 17.84 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.52 24.5c0-1.64-.15-3.22-.42-4.74H24v8.98h12.67c-.55 2.94-2.2 5.43-4.68 7.1l7.18 5.58C43.37 37.07 46.52 31.27 46.52 24.5z" />
      <path fill="#FBBC05" d="M10.85 28.24A14.6 14.6 0 0 1 9.5 24c0-1.48.25-2.91.67-4.24l-7.13-5.54A23.93 23.93 0 0 0 0 24c0 3.87.92 7.53 2.56 10.77l7.18-5.58c-.48-1.38-.89-2.69-.89-4.95z" transform="translate(.35 -.24)" />
      <path fill="#34A853" d="M24 47c5.5 0 10.12-1.82 13.49-4.94l-7.18-5.58C28.54 37.92 26.38 38.5 24 38.5c-6.16 0-11.4-3.89-13.15-9.26l-7.18 5.58C7.07 42.52 14.82 47 24 47z" />
    </svg>
  );
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function AuthPage({ isOpen, onClose }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [step, setStep] = useState<AuthStep>("options");

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [challengeId, setChallengeId] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendIn, setResendIn] = useState(0);

  const isLogin = mode === "login";

  useEffect(() => {
    if (!isOpen) {
      setStep("options");
      setEmail("");
      setOtp("");
      setChallengeId("");
      setError("");
      setLoading(false);
      setResendIn(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (resendIn <= 0) return;
    const timer = window.setTimeout(() => setResendIn((v) => v - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendIn]);

  function closeAndReset() {
    setStep("options");
    setEmail("");
    setOtp("");
    setChallengeId("");
    setError("");
    setLoading(false);
    setResendIn(0);
    onClose();
  }

  async function sendOtp() {
    const normalizedEmail = email.trim().toLowerCase();

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await apiFetch<RequestOtpResponse>("/auth/email/request-otp", {
        method: "POST",
        body: JSON.stringify({
          email: normalizedEmail,
          mode,
        }),
      });

      setEmail(normalizedEmail);
      setChallengeId(data.challengeId);
      setStep("otp");
      setOtp("");
      setResendIn(data.resendAfterSec ?? 30);
    } catch (e) {
      const message = e instanceof Error ? e.message : "Could not send OTP. Please try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function verifyOtp() {
    if (!otp.trim() || otp.trim().length < 4) {
      setError("Enter the OTP sent to your email.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const data = await apiFetch<VerifyOtpResponse>("/auth/email/verify-otp", {
        method: "POST",
        body: JSON.stringify({
          email,
          otp: otp.trim(),
          challengeId,
          mode,
        }),
      });

      const token = data.accessToken ?? data.token;
      if (token) persistAccessToken(token);

      closeAndReset();
    } catch (e) {
      const message = e instanceof Error ? e.message : "OTP verification failed.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }

  async function resendOtp() {
    if (resendIn > 0 || loading) return;
    await sendOtp();
  }

  function openOAuthGoogle() {
    window.location.href = getGoogleOAuthUrl(mode);
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeAndReset}
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 24 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[450px] px-4"
          >
            <div className="relative min-h-[300px] bg-[#111] border border-white/10 rounded-2xl p-7 shadow-2xl">
              <button
                onClick={closeAndReset}
                className="absolute top-4 right-4 text-white/30 hover:text-white/70 transition-colors"
                aria-label="Close auth modal"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="text-center mb-6">
                <div className="text-2xl font-black tracking-widest mb-1">
                  <span className="text-white">ROAST </span>
                  <span className="text-[#e05a3a]">ARENA</span>
                </div>
                <p className="text-white/40 text-xs tracking-[0.2em] uppercase">
                  {isLogin ? "Welcome back." : "Create your account."}
                </p>
              </div>

              <div className="mb-5 grid grid-cols-2 rounded-full border border-white/15 p-1">
                <button
                  onClick={() => {
                    setMode("login");
                    setStep("options");
                    setError("");
                  }}
                  className={`rounded-full py-2 text-xs font-bold tracking-[0.18em] uppercase transition ${
                    isLogin ? "bg-[#a8ff00] text-black" : "text-white/70 hover:text-white"
                  }`}
                >
                  Log In
                </button>
                <button
                  onClick={() => {
                    setMode("signup");
                    setStep("options");
                    setError("");
                  }}
                  className={`rounded-full py-2 text-xs font-bold tracking-[0.18em] uppercase transition ${
                    !isLogin ? "bg-[#a8ff00] text-black" : "text-white/70 hover:text-white"
                  }`}
                >
                  Sign Up
                </button>
              </div>

              {step === "options" && (
                <div className="space-y-3">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setStep("email");
                      setError("");
                    }}
                    className="w-full flex items-center justify-between px-5 py-4 bg-black border-2 border-[#a8ff00] rounded-full font-bold text-sm tracking-widest text-white uppercase"
                  >
                    <Mail className="w-5 h-5 text-[#a8ff00]" strokeWidth={2.5} />
                    <span>
                      {isLogin ? "Continue with " : "Sign up with "}
                      <span className="text-[#a8ff00]">Email</span>
                    </span>
                    <ArrowRight className="w-4 h-4 text-white/60" />
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={openOAuthGoogle}
                    className="w-full flex items-center justify-between px-5 py-4 bg-black border border-white/20 rounded-full font-bold text-sm tracking-widest text-white uppercase"
                  >
                    <GoogleIcon />
                    <span>{isLogin ? "Continue with Google" : "Sign up with Google"}</span>
                    <ArrowRight className="w-4 h-4 text-white/60" />
                  </motion.button>
                </div>
              )}

              {step === "email" && (
                <div className="space-y-4">
                  <label className="block">
                    <span className="text-xs text-white/60 tracking-[0.14em] uppercase">Email Address</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="mt-2 w-full rounded-xl border border-white/20 bg-black px-4 py-3 text-white placeholder:text-white/35 outline-none focus:border-[#a8ff00]"
                    />
                  </label>

                  {error && <p className="text-sm text-red-400">{error}</p>}

                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setStep("options");
                        setError("");
                      }}
                      className="flex-1 rounded-xl border border-white/20 py-3 text-sm font-semibold tracking-wide text-white/80 hover:text-white"
                    >
                      Back
                    </button>
                    <button
                      onClick={sendOtp}
                      disabled={loading}
                      className="flex-1 rounded-xl border border-[#a8ff00] bg-[#a8ff00] py-3 text-sm font-bold tracking-wide text-black disabled:opacity-60"
                    >
                      {loading ? "Sending..." : "Send OTP"}
                    </button>
                  </div>
                </div>
              )}

              {step === "otp" && (
                <div className="space-y-4">
                  <p className="text-sm text-white/70">
                    Enter the OTP sent to <span className="text-white">{email}</span>
                  </p>

                  <label className="block">
                    <span className="text-xs text-white/60 tracking-[0.14em] uppercase">OTP Code</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                      placeholder="Enter 6-digit code"
                      className="mt-2 w-full rounded-xl border border-white/20 bg-black px-4 py-3 text-white placeholder:text-white/35 outline-none focus:border-[#a8ff00]"
                    />
                  </label>

                  {error && <p className="text-sm text-red-400">{error}</p>}

                  <div className="flex gap-3">
                    <button
                      onClick={() => {
                        setStep("email");
                        setOtp("");
                        setError("");
                      }}
                      className="flex-1 rounded-xl border border-white/20 py-3 text-sm font-semibold tracking-wide text-white/80 hover:text-white"
                    >
                      Change Email
                    </button>
                    <button
                      onClick={verifyOtp}
                      disabled={loading}
                      className="flex-1 rounded-xl border border-[#a8ff00] bg-[#a8ff00] py-3 text-sm font-bold tracking-wide text-black disabled:opacity-60"
                    >
                      {loading ? "Verifying..." : "Verify OTP"}
                    </button>
                  </div>

                  <button
                    onClick={resendOtp}
                    disabled={loading || resendIn > 0}
                    className="w-full text-xs tracking-[0.12em] uppercase text-white/60 hover:text-white disabled:opacity-40"
                  >
                    {resendIn > 0 ? `Resend OTP in ${resendIn}s` : "Resend OTP"}
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
