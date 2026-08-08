import { motion, AnimatePresence } from "motion/react";
import { ArrowRight, X } from "lucide-react";
import { getGoogleOAuthUrl } from "../../services/api";
import { RA_COLORS, RA_FONTS, withAlpha } from "../../app/theme";

interface AuthPageProps {
  isOpen: boolean;
  onClose: () => void;
  /** Where to land once Google sign-in completes, e.g. "/matchmaking". */
  next?: string;
}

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

export default function AuthPage({ isOpen, onClose, next }: AuthPageProps) {
  function openOAuthGoogle() {
    window.location.href = getGoogleOAuthUrl(next);
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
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
                onClick={onClose}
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
                  ENTER THE ARENA.
                </div>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 4 }}>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={openOAuthGoogle}
                  style={{
                    display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
                    padding: "13px 18px", borderRadius: 12, border: `3px solid ${RA_COLORS.lime}`,
                    background: RA_COLORS.bgDark, color: RA_COLORS.cream, fontFamily: RA_FONTS.body,
                    fontWeight: 700, fontSize: 13.5, cursor: "pointer",
                  }}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <GoogleIcon /> CONTINUE WITH GOOGLE
                  </span>
                  <ArrowRight className="w-4 h-4" style={{ color: RA_COLORS.creamFaint }} />
                </motion.button>

                <p style={{ textAlign: "center", fontSize: 11.5, color: RA_COLORS.creamFainter, lineHeight: 1.5, margin: "6px 0 0" }}>
                  New here? Signing in with Google creates your account automatically.
                  <br />
                  By continuing you agree to talk trash responsibly.
                </p>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
