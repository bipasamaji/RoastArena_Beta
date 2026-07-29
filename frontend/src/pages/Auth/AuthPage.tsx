import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Mail, ArrowRight, X } from "lucide-react";
import { getGoogleOAuthUrl, requestEmailOtp, verifyEmailOtp } from "../../services/api";
import { persistAccessToken } from "../../store";
import { RA_COLORS, RA_FONTS, withAlpha } from "../../app/theme";

interface AuthPageProps {
  isOpen: boolean;
  onClose: () => void;
}

type AuthMode = "login" | "signup";
type AuthStep = "options" | "email" | "otp";

function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">
      <path fill="#EA4335" d="M24 9.5c3.14 0 5.95 1.08 8.17 2.85l6.1-6.1C34.46 3.09 29.5 1 24 1 14.82 1 7.07 6.48 3.72 14.22l7.13 5.54C12.6 13.39 17.84 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.52 24.5c0-1.64-.15-3.22-.42-4.74H24v8.98h12.67c-.55 2.94-2.2 5.43-4.68 7.1l7.18 5.58C43.37 37.07 46.52 31.27 46.52 24.5z" />
      <path fill="#FBBC05" d="M10.85 28.24A14.6 14.6 0 0 1 9.5 24c0-1.48.25-2.91.67-4.24l-7.13-5.54A23.93 23.93 0 0 0 0 24c0 3.87.92 7.53 2.56 10.77l7.18-5.58c-.48-1.38-.89-2.69-.89-4.95z" transform="translate(.35 -.24)" />
      <path fill="#34A853" d="M24 47c5.5 0 10.12-1.82 13.49-4.94l-7.18-5.58C28.54 37.92 26.38 38.5 24 38.5c-6.16 0-11.4-3.89-13.15-9.26l-7.18 5.58C7.07 42.52 14.82 47 24 47z" />
    </svg>
  );
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const fieldStyle = {
  marginTop: 8,
  width: "100%",
  boxSizing: "border-box" as const,
  borderRadius: 12,
  border: `3px solid ${withAlpha(RA_COLORS.cream, 0.25)}`,
  background: RA_COLORS.bgDark,
  padding: "12px 16px",
  color: RA_COLORS.cream,
  fontFamily: RA_FONTS.body,
  fontSize: 14,
  outline: "none",
};

export default function AuthPage({ isOpen, onClose }: AuthPageProps) {
  const [mode, setMode] = useState<AuthMode>("login");
  const [step, setStep] = useState<AuthStep>("options");

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [resendIn, setResendIn] = useState(0);

  const isLogin = mode === "login";

  useEffect(() => {
    if (!isOpen) {
      setStep("options");
      setEmail("");
      setOtp("");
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

      await requestEmailOtp(normalizedEmail);

      setEmail(normalizedEmail);

      setStep("otp");
      setOtp("");
      setResendIn(30);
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

      const data = await verifyEmailOtp(email, otp.trim());
      persistAccessToken(data.access_token);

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
    window.location.href = getGoogleOAuthUrl();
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
            className="fixed inset-0 z-50"
            style={{ background: withAlpha(RA_COLORS.bgDark, 0.75), backdropFilter: "blur(4px)" }}
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.92, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.92, y: 24 }}
            transition={{ duration: 0.25, ease: "easeOut" }}
            className="fixed z-50 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[380px] px-4"
            style={{ fontFamily: RA_FONTS.body }}
          >
            <div
              className="relative"
              style={{
                border: `4px solid ${RA_COLORS.cream}`, borderRadius: 22, background: RA_COLORS.bgCard,
                padding: "30px 26px 26px", boxShadow: `9px 9px 0 ${RA_COLORS.pink}`, color: RA_COLORS.cream,
              }}
            >
              <button
                onClick={closeAndReset}
                className="absolute transition-colors"
                style={{ top: 16, right: 18, color: RA_COLORS.creamFaint, background: "transparent", border: "none", cursor: "pointer" }}
                aria-label="Close auth modal"
              >
                <X className="w-4 h-4" />
              </button>

              <div style={{ textAlign: "center", marginBottom: 22 }}>
                <div style={{ fontFamily: RA_FONTS.display, fontSize: 22 }}>
                  ROAST <span style={{ color: RA_COLORS.pink }}>ARENA</span>
                </div>
                <div style={{ fontFamily: RA_FONTS.mono, fontSize: 11, fontWeight: 700, color: RA_COLORS.creamFaint, letterSpacing: "1px", marginTop: 6 }}>
                  {isLogin ? "WELCOME BACK." : "JOIN THE ARENA."}
                </div>
              </div>

              <div style={{ display: "flex", border: `3px solid ${withAlpha(RA_COLORS.cream, 0.4)}`, borderRadius: 999, padding: 4, marginBottom: 20 }}>
                <button
                  onClick={() => { setMode("login"); setStep("options"); setError(""); }}
                  style={{
                    flex: 1, padding: "9px 0", borderRadius: 999, border: "none", cursor: "pointer",
                    fontFamily: RA_FONTS.display, fontSize: 12.5,
                    background: isLogin ? RA_COLORS.lime : "transparent",
                    color: isLogin ? RA_COLORS.bg : RA_COLORS.creamFaint,
                  }}
                >
                  LOG IN
                </button>
                <button
                  onClick={() => { setMode("signup"); setStep("options"); setError(""); }}
                  style={{
                    flex: 1, padding: "9px 0", borderRadius: 999, border: "none", cursor: "pointer",
                    fontFamily: RA_FONTS.display, fontSize: 12.5,
                    background: !isLogin ? RA_COLORS.lime : "transparent",
                    color: !isLogin ? RA_COLORS.bg : RA_COLORS.creamFaint,
                  }}
                >
                  SIGN UP
                </button>
              </div>

              {step === "options" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 18 }}>
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => { setStep("email"); setError(""); }}
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
                      padding: "13px 18px", borderRadius: 12, border: `3px solid ${RA_COLORS.lime}`,
                      background: "transparent", color: RA_COLORS.cream, fontFamily: RA_FONTS.body,
                      fontWeight: 700, fontSize: 13.5, cursor: "pointer",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <Mail className="w-4 h-4" style={{ color: RA_COLORS.lime }} strokeWidth={2.5} />
                      {isLogin ? "CONTINUE WITH " : "SIGN UP WITH "}
                      <span style={{ color: RA_COLORS.lime }}>EMAIL</span>
                    </span>
                    <ArrowRight className="w-4 h-4" style={{ color: RA_COLORS.creamFaint }} />
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={openOAuthGoogle}
                    style={{
                      display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
                      padding: "13px 18px", borderRadius: 12, border: `3px solid ${withAlpha(RA_COLORS.cream, 0.4)}`,
                      background: RA_COLORS.bgDark, color: RA_COLORS.cream, fontFamily: RA_FONTS.body,
                      fontWeight: 700, fontSize: 13.5, cursor: "pointer",
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <GoogleIcon /> {isLogin ? "CONTINUE WITH GOOGLE" : "SIGN UP WITH GOOGLE"}
                    </span>
                    <ArrowRight className="w-4 h-4" style={{ color: RA_COLORS.creamFaint }} />
                  </motion.button>

                  <p style={{ textAlign: "center", fontSize: 11.5, color: RA_COLORS.creamFainter, lineHeight: 1.5, margin: "6px 0 0" }}>
                    By continuing you agree to talk trash responsibly.
                  </p>
                </div>
              )}

              {step === "email" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <label style={{ display: "block" }}>
                    <span style={{ fontSize: 11, color: RA_COLORS.creamFaint, letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 700 }}>
                      Email Address
                    </span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      style={fieldStyle}
                      onFocus={(e) => (e.target.style.borderColor = RA_COLORS.lime)}
                      onBlur={(e) => (e.target.style.borderColor = withAlpha(RA_COLORS.cream, 0.25))}
                    />
                  </label>

                  {error && <p style={{ fontSize: 13, color: RA_COLORS.pink, margin: 0 }}>{error}</p>}

                  <div style={{ display: "flex", gap: 12 }}>
                    <button
                      onClick={() => { setStep("options"); setError(""); }}
                      style={{
                        flex: 1, borderRadius: 12, border: `3px solid ${withAlpha(RA_COLORS.cream, 0.3)}`, background: "transparent",
                        padding: "12px 0", fontSize: 13, fontWeight: 700, color: RA_COLORS.creamDim, cursor: "pointer",
                      }}
                    >
                      Back
                    </button>
                    <button
                      onClick={sendOtp}
                      disabled={loading}
                      style={{
                        flex: 1, borderRadius: 12, border: `3px solid ${RA_COLORS.lime}`, background: RA_COLORS.lime,
                        padding: "12px 0", fontSize: 13, fontFamily: RA_FONTS.display, color: RA_COLORS.bg,
                        cursor: loading ? "default" : "pointer", opacity: loading ? 0.6 : 1,
                      }}
                    >
                      {loading ? "SENDING…" : "SEND OTP"}
                    </button>
                  </div>
                </div>
              )}

              {step === "otp" && (
                <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                  <p style={{ fontSize: 13, color: RA_COLORS.creamDim, margin: 0 }}>
                    Enter the OTP sent to <span style={{ color: RA_COLORS.cream, fontWeight: 700 }}>{email}</span>
                  </p>

                  <label style={{ display: "block" }}>
                    <span style={{ fontSize: 11, color: RA_COLORS.creamFaint, letterSpacing: "0.1em", textTransform: "uppercase", fontWeight: 700 }}>
                      OTP Code
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                      placeholder="Enter 6-digit code"
                      style={fieldStyle}
                      onFocus={(e) => (e.target.style.borderColor = RA_COLORS.lime)}
                      onBlur={(e) => (e.target.style.borderColor = withAlpha(RA_COLORS.cream, 0.25))}
                    />
                  </label>

                  {error && <p style={{ fontSize: 13, color: RA_COLORS.pink, margin: 0 }}>{error}</p>}

                  <div style={{ display: "flex", gap: 12 }}>
                    <button
                      onClick={() => { setStep("email"); setOtp(""); setError(""); }}
                      style={{
                        flex: 1, borderRadius: 12, border: `3px solid ${withAlpha(RA_COLORS.cream, 0.3)}`, background: "transparent",
                        padding: "12px 0", fontSize: 13, fontWeight: 700, color: RA_COLORS.creamDim, cursor: "pointer",
                      }}
                    >
                      Change Email
                    </button>
                    <button
                      onClick={verifyOtp}
                      disabled={loading}
                      style={{
                        flex: 1, borderRadius: 12, border: `3px solid ${RA_COLORS.lime}`, background: RA_COLORS.lime,
                        padding: "12px 0", fontSize: 13, fontFamily: RA_FONTS.display, color: RA_COLORS.bg,
                        cursor: loading ? "default" : "pointer", opacity: loading ? 0.6 : 1,
                      }}
                    >
                      {loading ? "VERIFYING…" : "VERIFY OTP"}
                    </button>
                  </div>

                  <button
                    onClick={resendOtp}
                    disabled={loading || resendIn > 0}
                    style={{
                      width: "100%", fontSize: 11, letterSpacing: "0.1em", textTransform: "uppercase",
                      color: RA_COLORS.creamFaint, background: "transparent", border: "none",
                      cursor: loading || resendIn > 0 ? "default" : "pointer",
                      opacity: loading || resendIn > 0 ? 0.4 : 1, padding: "4px 0",
                    }}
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
